// ============================================================================
// ReactorLab // Учебный симулятор базовых принципов ВВЭР-1200 (проект В-491, ЛАЭС-2)
// main.js — Главный диспетчер UI, обработчики событий, звук, телеметрия и mainLoop
// ============================================================================

// Инженерная температурная шкала теплоносителя (Slate Light SCADA)
var THERMAL_COLOR_SCALE = window.THERMAL_COLOR_SCALE || {
  COLD_COOLING: '#0EA5E9',     // 10°C – 45°C: Ледяной лазурный (водозабор, градирни, подпитка)
  RETURN_CONDENSATE: '#06B6D4',// 45°C – 100°C: Глубокий циан (конденсат, возврат охлажденной воды)
  HOT_STEAM: '#F59E0B',        // 100°C – 280°C: Янтарный (2-й контур, паропроводы от ПГ к турбине)
  REACTOR_CORE: '#EF4444',     // 280°C – 330°C: Сигнальный коралловый (1-й контур под давлением, корпус, ГЦТ)
  CRITICAL_OVERHEAT: '#DC2626' // > 350°C: Глубокий кармин (аварийные уставки и перегрев ТВЭЛ)
};
window.THERMAL_COLOR_SCALE = THERMAL_COLOR_SCALE;

// Геометрия 163 ТВС активной зоны ВВЭР-1200 вынесена в core_cartogram.js

    // --- 3. ЖУРНАЛ СОБЫТИЙ БЩУ ---
    const eventLogEl = document.getElementById('eventLog');
    function addLog(message, type = 'info') {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      const entry = document.createElement('div');
      entry.className = 'log-entry ' + (type === 'warn' ? 'warn' : type === 'danger' ? 'danger' : type === 'ok' ? 'ok' : '');
      const timeSpan = document.createElement('span');
      timeSpan.className = 'log-time';
      timeSpan.textContent = `[${hh}:${mm}:${ss}]`;
      entry.appendChild(timeSpan);
      entry.appendChild(document.createTextNode(String(message)));
      if (eventLogEl) {
        eventLogEl.prepend(entry);
        while (eventLogEl.children.length > 60) {
          eventLogEl.removeChild(eventLogEl.lastChild);
        }
      }
      const lastLogEl = document.getElementById('svbuLastLog');
      if (lastLogEl) {
        lastLogEl.textContent = `[${hh}:${mm}:${ss}] ${String(message)}`;
        lastLogEl.dataset.type = type === 'warn' || type === 'danger' || type === 'ok' ? type : 'info';
      }
    }

    const btnClearLog = document.getElementById('btnClearLog');
    if (btnClearLog) {
      btnClearLog.addEventListener('click', () => {
        if (eventLogEl) eventLogEl.innerHTML = '';
        addLog('Оперативный журнал БЩУ очищен оператором.', 'info');
      });
    }

    // --- 4. ПРОЦЕДУРНЫЙ ЗВУКОВОЙ ДВИЖОК (WEB AUDIO API) ---
    const sound = {

      enabled: false,
      ctx: null,
      pumpOsc: null,
      pumpGain: null,
      steamNoiseGain: null,

      init() {
        if (this.ctx) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();

        // Гул ГЦНА-1391 и турбоагрегата (50 Гц + гармоника 100 Гц)
        this.pumpOsc = this.ctx.createOscillator();
        this.pumpOsc.type = 'sawtooth';
        this.pumpOsc.frequency.value = 50;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 140;

        this.pumpGain = this.ctx.createGain();
        this.pumpGain.gain.value = 0.0;

        this.pumpOsc.connect(filter);
        filter.connect(this.pumpGain);
        this.pumpGain.connect(this.ctx.destination);
        this.pumpOsc.start();

        // Белый шум для шипения пара (БРУ-А / БРУ-К / ИПУ КД)
        const bufferSize = this.ctx.sampleRate * 2;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
        const whiteNoise = this.ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const bandpass = this.ctx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.value = 1100;

        this.steamNoiseGain = this.ctx.createGain();
        this.steamNoiseGain.gain.value = 0.0;

        whiteNoise.connect(bandpass);
        bandpass.connect(this.steamNoiseGain);
        this.steamNoiseGain.connect(this.ctx.destination);
        whiteNoise.start();
      },

      toggle() {
        try {
          if (!this.ctx) this.init();
          if (!this.ctx) return;
          if (this.ctx.state === 'suspended') this.ctx.resume();
        } catch (_audioErr) {
          return;
        }
        this.enabled = !this.enabled;
        const btn = document.getElementById('btnAudio');
        const soundLabel = this.enabled ? 'Звук: включён' : 'Звук: выключен';
        btn.textContent = this.enabled ? '🔊' : '🔇';
        btn.title = soundLabel;
        btn.setAttribute('aria-label', soundLabel);
        btn.setAttribute('aria-pressed', this.enabled ? 'true' : 'false');
        btn.classList.toggle('active', this.enabled);
        if (!this.enabled && this.pumpGain && this.steamNoiseGain) {
          this.pumpGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
          this.steamNoiseGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
        } else {
          this.click(660);
        }
      },

      click(freq = 520) {
        if (!this.enabled || !this.ctx) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.08, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.055);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.06);
      },

      alarmAZ1() {
        if (!this.enabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        for (let i = 0; i < 4; i++) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(880, now + i * 0.22);
          osc.frequency.setValueAtTime(620, now + i * 0.22 + 0.1);
          g.gain.setValueAtTime(0.09, now + i * 0.22);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.22 + 0.2);
          osc.connect(g);
          g.connect(this.ctx.destination);
          osc.start(now + i * 0.22);
          osc.stop(now + i * 0.22 + 0.21);
        }
      },

      updateContinuous() {
        if (!this.enabled || !this.ctx) return;
        const avgFlow = sim.loops.reduce((s, l) => s + l.flowPct, 0) / 400;
        const humLevel = 0.015 + 0.035 * avgFlow * (sim.thermalPowerMW / 3200);
        this.pumpOsc.frequency.setTargetAtTime(42 + 20 * avgFlow, this.ctx.currentTime, 0.1);
        this.pumpGain.gain.setTargetAtTime(humLevel, this.ctx.currentTime, 0.15);

        const isVenting = sim.bruAOpen || sim.bruKOpen || sim.ipuKdOpen || sim.primaryLeakActive;
        this.steamNoiseGain.gain.setTargetAtTime(isVenting ? 0.065 : 0.0, this.ctx.currentTime, 0.1);
      }
    };

    window.sound = sound;
    document.getElementById('btnAudio').addEventListener('click', () => sound.toggle());



    // Словарь понятных объяснений «Простыми словами» для всех узлов (включая 3D-сцену)
    const plainExplanations = {
      reactor: 'Реактор — это «сердце» станции. Внутри него урановое топливо делится и выделяет огромное количество тепла, нагревая воду 1-го контура до 329,7 °C.',
      core: 'Активная зона — это 163 шестигранных кассеты с урановыми таблетками. Чем выше поток нейтронов, тем сильнее греется топливо и ярче голубое свечение Черенкова.',
      drives: 'Приводы СУЗ удерживают поглощающие стержни над зоной. При опасности они обесточиваются, и стержни под собственным весом падают вниз за 3–4 секунды, мгновенно глуша реактор.',
      kd: 'Компенсатор давления (КД) работает как «паровая подушка» в скороварке: он держит давление 160 атмосфер (16,2 МПа), чтобы вода в реакторе не закипала даже при 329,7 °C.',
      pgv: 'Парогенератор (ПГВ) — это гигантский теплообменник. Радиоактивная вода 1-го контура течет внутри 11 тысяч тонких трубок и через их стенки кипятит чистую воду 2-го контура, превращая её в пар, но не смешиваясь с ней.',
      gcna: 'Главный циркуляционный насос (ГЦНА) — мощнейший насос с тяжелым маховиком, который непрерывно прокачивает горячую воду через реактор и парогенераторы.',
      gpk: 'Главный паровой коллектор (ГПК) собирает чистый пар от всех четырех парогенераторов в одну магистраль, чтобы направить его на лопатки паровой турбины.',
      bruk: 'БРУ-К — это предохранительный клапан, который при резком снижении нагрузки турбины сбрасывает лишний пар прямо в конденсатор, чтобы не поднималось давление в парогенераторах.',
      brua: 'БРУ-А — аварийный клапан сброса чистого пара из 2-го контура в атмосферу, если конденсатор не может принять избыток пара.',
      turbine: 'Паровая турбина работает как ветряк: струя пара под давлением 70 атмосфер раскручивает её лопатки со скоростью 50 оборотов в секунду (3000 об/мин).',
      generator: 'Генератор сидит на одном валу с турбиной и превращает механическое вращение в электрический ток мощностью 1200 МВт для городов и заводов.',
      condenser: 'Конденсатор охлаждает отработавший после турбины пар холодной водой из градирен, снова превращая пар в жидкую воду для повторного цикла.',
      pen: 'Питательные электронасосы (ПЭН) под высоким давлением закачивают остывшую воду из конденсатора обратно в парогенераторы, замыкая 2-й контур.',
      saoz: 'САОЗ — система аварийного охлаждения зоны. В проекте В-491 она объединяет 4 канала активных насосов высокого и низкого давления (JND, JNG-1) и 4 пассивные гидроёмкости ГЕ-1 с раствором борной кислоты под давлением азота 5,9 МПа.',
      spot: 'СПОТ ПГ — водоохлаждаемая система пассивного отвода тепла (проект В-491). При обесточивании пар из парогенераторов конденсируется в теплообменниках ТОАР, погружённых в баки запаса воды БАОТ (4 × 538 м³) на куполе, а конденсат самотёком возвращается в ПГ.',
      ulr: 'Ловушка расплава (УЛР) — стальная воронка со специальным керамическим наполнителем под днищем реактора. При самой тяжелой запроектной аварии она удержит и остудит расплав внутри здания.',
      tvs: 'Каждая шестигранная кассета ТВС-2М содержит 312 тонких циркониевых трубочек (твэлов) с таблетками диоксида урана. Вода проходит снизу вверх вдоль твэлов и забирает тепло.'
    };

    function resolvePlainText(title, explicitSimple) {
      if (explicitSimple) return explicitSimple;
      const t = (title || '').toLowerCase();
      if (t.includes('гпк') || t.includes('коллектор')) return plainExplanations.gpk;
      if (t.includes('бру-к')) return plainExplanations.bruk;
      if (t.includes('бру-а')) return plainExplanations.brua;
      if (t.includes('компенсатор') || t.includes('кд')) return plainExplanations.kd;
      if (t.includes('пэн') || t.includes('питательн')) return plainExplanations.pen;
      if (t.includes('саоз') || t.includes('гидроемк')) return plainExplanations.saoz;
      if (t.includes('спот')) return plainExplanations.spot;
      if (t.includes('улр') || t.includes('ловушк')) return plainExplanations.ulr;
      if (t.includes('парогенератор') || t.includes('пгв')) return plainExplanations.pgv;
      if (t.includes('гцна') || t.includes('циркуляционн')) return plainExplanations.gcna;
      if (t.includes('турбин')) return plainExplanations.turbine;
      if (t.includes('генератор') || t.includes('тзв')) return plainExplanations.generator;
      if (t.includes('конденсатор')) return plainExplanations.condenser;
      if (t.includes('привод') || t.includes('шэм')) return plainExplanations.drives;
      if (t.includes('твс') || t.includes('сборк')) return plainExplanations.tvs;
      if (t.includes('активная зона')) return plainExplanations.core;
      return plainExplanations.reactor;
    }

    // --- 6. ПЕРСОНАЛЬНЫЕ МИНИ-ГРАФИКИ 3 ПОСТОВ УПРАВЛЕНИЯ (REAL-TIME CHARTS) ---
    const chartHistory = {
      maxPoints: 180,
      powerTh: [],
      powerEl: [],
      armSet: [],
      rodG10: [],
      xenon: [],
      turbValve: [],
      gridFreq: [],
      p1: [],
      p2: [],
      subcool: [],
      t: [] // время модели для подписи окна тренда
    };

    for (let i = 0; i < chartHistory.maxPoints; i++) {
      chartHistory.powerTh.push(3200);
      chartHistory.powerEl.push(1200);
      chartHistory.armSet.push(3200);
      chartHistory.rodG10.push(72.4);
      chartHistory.xenon.push(1.0);
      chartHistory.turbValve.push(100);
      chartHistory.gridFreq.push(3000);
      chartHistory.p1.push(16.2);
      chartHistory.p2.push(7.0);
      chartHistory.subcool.push(19.46);
      chartHistory.t.push(null);
    }

    let lastChartSampleTime = 0;
    function sampleCharts(nowMs, force = false) {
      if (!force && (nowMs - lastChartSampleTime < 140 || sim.timeSpeed === 0)) return;
      lastChartSampleTime = nowMs;

      const pushCap = (arr, val) => {
        arr.push(val);
        if (arr.length > chartHistory.maxPoints) arr.shift();
      };

      const turbRpmVal = typeof sim.turbineRpm === 'number' ? sim.turbineRpm : 3000.0;
      const freqHz = sim.acPower === false ? 0.0 : (typeof sim.gridFreqHz === 'number' ? sim.gridFreqHz : 50.0);
      pushCap(chartHistory.powerTh, sim.thermalPowerMW);
      pushCap(chartHistory.powerEl, sim.electricalPowerMW);
      pushCap(chartHistory.armSet, sim.armTargetMW);
      pushCap(chartHistory.rodG10, sim.group10Pos);
      pushCap(chartHistory.xenon, sim.xenon135);
      pushCap(chartHistory.turbValve, sim.turbineValvePct);
      pushCap(chartHistory.gridFreq, turbRpmVal);
      pushCap(chartHistory.p1, sim.primaryPressureMPa);
      pushCap(chartHistory.p2, sim.steamHeaderPressMPa);
      pushCap(chartHistory.subcool, sim.subcoolingMarginC);
      pushCap(chartHistory.t, sim.time);

      // Каждая кривая масштабируется по своим данным (с минимальным размахом minSpan),
      // поэтому изменения видны; шкала слева — у первой кривой, значения всех — в легенде над графиком
      drawMultiChart('chartPower', [
        { data: chartHistory.powerTh, name: 'Nт', unit: 'МВт', dec: 0, minSpan: 200, color: '#EA580C', width: 1.9 },
        { data: chartHistory.armSet, name: 'уставка АРМ', unit: 'МВт', dec: 0, scaleOf: 0, color: '#D97706', width: 1.2, dashed: true },
        { data: chartHistory.rodG10, name: 'Н гр. 12', unit: '%', dec: 1, minSpan: 10, color: '#0284C7', width: 1.5 },
        { data: chartHistory.xenon, name: 'Xe', unit: 'отн.', dec: 2, minSpan: 0.2, color: '#7C3AED', width: 1.4 }
      ]);

      drawMultiChart('chartNeutronics', [
        { data: chartHistory.powerEl, name: 'Nэ', unit: 'МВт', dec: 0, minSpan: 100, color: '#16A34A', width: 1.9 },
        { data: chartHistory.turbValve, name: 'РК турбины', unit: '%', dec: 0, minSpan: 10, color: '#64748B', width: 1.5 },
        { data: chartHistory.gridFreq, name: 'n ротора', unit: 'об/мин', dec: 0, minSpan: 100, color: '#0284C7', width: 1.4 }
      ]);

      drawMultiChart('chartPressure', [
        { data: chartHistory.p1, name: 'P₁', unit: 'МПа', dec: 2, minSpan: 0.5, color: '#EA580C', width: 1.9 },
        { data: chartHistory.p2, name: 'P₂', unit: 'МПа', dec: 2, minSpan: 0.5, color: '#0284C7', width: 1.5 },
        { data: chartHistory.subcool, name: 'ΔTнас', unit: '°C', dec: 1, minSpan: 5, color: '#16A34A', width: 1.5 }
      ]);
    }

    const fmtTrend = (v, dec) => (typeof v === 'number' && isFinite(v) ? v.toFixed(dec).replace('.', ',') : '—');

    function drawMultiChart(canvasId, seriesList) {
      const c = document.getElementById(canvasId);
      if (!c) return;
      const rect = c.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      // Легенда: цвет, обозначение и текущее значение каждой кривой
      const box = c.parentElement;
      let legend = box && box.querySelector('.ctl-chart-legend');
      if (box && !legend) {
        legend = document.createElement('div');
        legend.className = 'ctl-chart-legend';
        box.insertBefore(legend, c);
      }
      if (legend) {
        const html = seriesList.map((sr) => {
          const v = sr.data[sr.data.length - 1];
          return `<span><i style="background:${sr.color}${sr.dashed ? ';opacity:.6' : ''}"></i>${sr.name} <b>${fmtTrend(v, sr.dec)}</b> ${sr.unit}</span>`;
        }).join('');
        if (legend.innerHTML !== html) legend.innerHTML = html;
      }

      const dpr = window.devicePixelRatio || 1;
      const W = Math.floor(rect.width * dpr);
      const H = Math.floor(rect.height * dpr);
      if (c.width !== W || c.height !== H) {
        c.width = W;
        c.height = H;
      }
      const ctxC = c.getContext('2d');
      ctxC.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;
      ctxC.clearRect(0, 0, w, h);

      const padL = 40;
      const padR = 6;
      const padT = 6;
      const padB = 13;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;

      // Диапазон каждой кривой
      const ranges = seriesList.map((sr) => {
        let lo = Infinity;
        let hi = -Infinity;
        sr.data.forEach((v) => { if (typeof v === 'number' && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } });
        if (!isFinite(lo)) { lo = 0; hi = 1; }
        const span = Math.max(hi - lo, sr.minSpan || 1);
        const mid = (hi + lo) / 2;
        return { lo: mid - span * 0.6, hi: mid + span * 0.6 };
      });
      seriesList.forEach((sr, i) => {
        if (typeof sr.scaleOf === 'number') {
          const base = ranges[sr.scaleOf];
          base.lo = Math.min(base.lo, ranges[i].lo);
          base.hi = Math.max(base.hi, ranges[i].hi);
        }
      });
      seriesList.forEach((sr, i) => { if (typeof sr.scaleOf === 'number') ranges[i] = ranges[sr.scaleOf]; });

      // Сетка: 4 горизонтальные линии
      ctxC.strokeStyle = '#C6D5DF';
      ctxC.lineWidth = 1;
      ctxC.beginPath();
      for (let k = 0; k <= 4; k++) {
        const y = Math.round(padT + (plotH * k) / 4) + 0.5;
        ctxC.moveTo(padL, y);
        ctxC.lineTo(w - padR, y);
      }
      ctxC.stroke();
      ctxC.strokeStyle = '#A9BDC9';
      ctxC.beginPath();
      ctxC.moveTo(padL + 0.5, padT);
      ctxC.lineTo(padL + 0.5, padT + plotH);
      ctxC.stroke();

      // Шкала слева — по первой кривой
      const r0 = ranges[0];
      const s0 = seriesList[0];
      ctxC.font = '600 9px Inter, "Segoe UI", sans-serif';
      ctxC.fillStyle = s0.color;
      ctxC.textAlign = 'right';
      ctxC.textBaseline = 'middle';
      const tickDec = Math.max(0, (s0.dec || 0) - 1);
      [0, 2, 4].forEach((k) => {
        const v = r0.hi - ((r0.hi - r0.lo) * k) / 4;
        ctxC.fillText(fmtTrend(v, tickDec), padL - 4, padT + (plotH * k) / 4);
      });

      // Ось времени: окно в секундах модели
      const tArr = chartHistory.t.filter((v) => typeof v === 'number');
      const windowS = tArr.length > 1 ? tArr[tArr.length - 1] - tArr[0] : 0;
      ctxC.fillStyle = '#2E4F6B';
      ctxC.textBaseline = 'alphabetic';
      ctxC.textAlign = 'left';
      ctxC.fillText(windowS > 0 ? `−${windowS >= 120 ? (windowS / 60).toFixed(1).replace('.', ',') + ' мин' : Math.round(windowS) + ' с'}` : '', padL + 2, h - 2);
      ctxC.textAlign = 'right';
      ctxC.fillText('сейчас', w - padR, h - 2);

      seriesList.forEach((sr, si) => {
        const arr = sr.data;
        if (arr.length < 2) return;
        const rg = ranges[si];
        ctxC.save();
        ctxC.beginPath();
        ctxC.rect(padL, padT - 1, plotW, plotH + 2);
        ctxC.clip();
        ctxC.strokeStyle = sr.color;
        ctxC.lineWidth = sr.width || 1.5;
        if (sr.dashed) ctxC.setLineDash([4, 3]);
        ctxC.beginPath();
        for (let i = 0; i < arr.length; i++) {
          const x = padL + (i / (chartHistory.maxPoints - 1)) * plotW;
          const norm = (arr[i] - rg.lo) / (rg.hi - rg.lo);
          const y = padT + (1 - Math.max(0, Math.min(1, norm))) * plotH;
          if (i === 0) ctxC.moveTo(x, y);
          else ctxC.lineTo(x, y);
        }
        ctxC.stroke();
        ctxC.restore();
      });
    }

    // --- ПАЛИТРА SCADA: СВЕТЛАЯ ТЕМА IAEA SCADA (ПРОМЫШЛЕННЫЙ СТАНДАРТ БЩУ АЭС) ---
    const SCADA_THEME = {
      bg: '#cbd5e1',            // Светлый стальной фон подложки
      grid: '#94a3b8',          // Сетка координат
      panelBg: '#ffffff',       // Светлые корпуса оборудования (#ffffff)
      border: '#475569',        // Темная окантовка 2px solid #475569
      textMain: '#0f172a',      // Четкие черные надписи (#0f172a)
      textMuted: '#475569',     // Матовый серый
      primaryCoolant: '#1d4ed8',// Насыщенный холодный синий (#1d4ed8)
      hotLeg: '#dc2626',        // Горячий красный (#dc2626)
      coldLeg: '#1d4ed8',       // Насыщенный холодный синий (#1d4ed8)
      steam: '#64748b',         // Паровой тракт
      feedwater: '#1d4ed8',     // Питательная вода
      statusOk: '#15803d',      // Норма
      statusWarn: '#b45309',    // Предупреждение
      statusAlarm: '#b91c1c'    // Авария
    };

    // --- 7. ЦЕНТРАЛЬНАЯ ИНТЕРАКТИВНАЯ 2D ВИЗУАЛИЗАЦИЯ (HTML5 CANVAS) ---
    const simCanvas = document.getElementById('simCanvas');
    const ctx = simCanvas.getContext('2d');
    const canvasContainer = document.getElementById('canvasContainer');
    const tooltipEl = document.getElementById('canvasTooltip');
    window.simCanvas = simCanvas;
    window.ctx = ctx;
    window.canvasContainer = canvasContainer;
    window.tooltipEl = tooltipEl;

    const cam = {
      x: 0,
      y: 0,
      zoom: 1.0,
      dragging: false,
      movedDuringDrag: false,
      startX: 0,
      startY: 0,
      mouseX: 0,
      mouseY: 0,
      worldX: 0,
      worldY: 0
    };

    window.canvasCam = cam;
    var activeHotspots = [];
    window.activeHotspots = activeHotspots;

    function isCore3DActive() {
      return sim.viewMode === 'core' && Boolean(sim.coreSubMode && sim.coreSubMode !== '2d');
    }

    function isCoreCompactCameraActive() {
      return sim.viewMode === 'core'
        && !isCore3DActive()
        && typeof window.isCoreCompactLayout === 'function'
        && window.isCoreCompactLayout();
    }

    function getBaseSceneSize() {
      if (sim.viewMode === 'systems') {
        return { w: 1360, h: 720 };
      }
      if (isCoreCompactCameraActive()) {
        return { w: 748, h: 596 };
      }
      return { w: 1160, h: 720 };
    }

    function syncCoreMobileMode() {
      const vp = document.getElementById('viewportScreen');
      const overlayTop = document.getElementById('canvasOverlayTop');
      const sysSwitch = document.getElementById('systemsSubSwitch');
      const viewCtrl = document.getElementById('canvasViewControls');
      const particlesBtn = document.getElementById('btnToggleParticles');
      const mobileBar = document.getElementById('coreMobileBar');
      const core3dOn = isCore3DActive();
      const compactCore = isCoreCompactCameraActive();

      if (vp) vp.classList.toggle('is-core-mobile', compactCore);
      if (mobileBar) mobileBar.hidden = !compactCore || core3dOn;

      if (sim.viewMode === 'core') {
        if (overlayTop) overlayTop.style.display = (!core3dOn && compactCore) ? 'flex' : 'none';
        if (sysSwitch) sysSwitch.style.display = 'none';
        if (viewCtrl) viewCtrl.style.display = (!core3dOn && compactCore) ? 'flex' : 'none';
        if (particlesBtn) particlesBtn.style.display = compactCore ? 'none' : '';
      } else if (particlesBtn) {
        particlesBtn.style.display = '';
      }
    }
    window.syncCoreMobileMode = syncCoreMobileMode;

    function getSimStageRect() {
      const compactCore = isCoreCompactCameraActive();
      const el = compactCore ? simCanvas : canvasContainer;
      return { el, rect: el.getBoundingClientRect(), compactCore };
    }

    function resizeSimCanvas() {
      const compactCore = isCoreCompactCameraActive();
      if (compactCore) {
        simCanvas.style.width = '';
        simCanvas.style.height = '';
      }
      const targetEl = compactCore ? simCanvas : canvasContainer;
      const rect = targetEl.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const dpr = window.devicePixelRatio || 1;
      simCanvas.width = Math.round(rect.width * dpr);
      simCanvas.height = Math.round(rect.height * dpr);
      if (!compactCore) {
        simCanvas.style.width = rect.width + 'px';
        simCanvas.style.height = rect.height + 'px';
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const setupCanvas = resizeSimCanvas;
    const resizeCanvas = resizeSimCanvas;
    window.setupCanvas = setupCanvas;
    window.resizeCanvas = resizeCanvas;
    window.resizeSimCanvas = resizeSimCanvas;
    function syncSimCanvasViewport() {
      resizeSimCanvas();
      syncCoreMobileMode();
      if (typeof syncTopbarActualHeight === 'function') syncTopbarActualHeight();
      if ((sim.viewMode === '3d' || isCore3DActive()) && typeof threeCtrl !== 'undefined' && threeCtrl.initialized) {
        threeCtrl.resize();
      } else if (sim.viewMode === 'core' || sim.viewMode === 'systems') {
        renderCanvas(0.016);
      } else if (sim.viewMode === 'controls') {
        sampleCharts(performance.now(), true);
      }
    }

    window.addEventListener('resize', syncSimCanvasViewport);
    window.addEventListener('orientationchange', () => {
      setTimeout(syncSimCanvasViewport, 120);
      setTimeout(syncSimCanvasViewport, 320);
    });
    resizeSimCanvas();

    function isCanvasUiTarget(target) {
      if (!target || typeof target.closest !== 'function') return false;
      return Boolean(target.closest(
        '#canvasOverlayTop, #coreMobileBar, #coreInfoPanel, .ctn-panel, .ctn-flyout, .ctn-status, .ctn-corner, .ctn-drawer-backdrop, #threeContainer'
      ));
    }

    function updateZoomReadout() {
      const txt = Math.round(cam.zoom * 100) + '%';
      const hud = document.getElementById('hudZoom');
      if (hud) hud.textContent = txt;
      const svbuHud = document.getElementById('svbuHudZoom');
      if (svbuHud) svbuHud.textContent = txt;
    }

    function zoomCanvasAtClientPoint(nextZoom, clientX, clientY) {
      const clamped = Math.max(0.55, Math.min(3.5, nextZoom));
      if (sim.viewMode === 'systems') {
        const host = document.getElementById('svbuMimicHost') || document.querySelector('#containmentView .ctn-stage');
        const r = host ? host.getBoundingClientRect() : getSimStageRect().rect;
        if (r.width >= 2 && r.height >= 2) {
          const ratio = clamped / Math.max(0.01, cam.zoom);
          const dx = (clientX - r.left) - r.width / 2;
          const dy = (clientY - r.top) - r.height / 2;
          cam.zoom = clamped;
          cam.x = dx - (dx - cam.x) * ratio;
          cam.y = dy - (dy - cam.y) * ratio;
          updateZoomReadout();
          return;
        }
      }
      const { rect } = getSimStageRect();
      if (rect.width < 2 || rect.height < 2) {
        cam.zoom = clamped;
        updateZoomReadout();
        return;
      }
      const sz = getBaseSceneSize();
      const oldZoom = cam.zoom;
      const oldScale = Math.min(rect.width / sz.w, rect.height / sz.h) * oldZoom;
      const newScale = Math.min(rect.width / sz.w, rect.height / sz.h) * clamped;
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      const baseLeftOld = (rect.width - sz.w * oldScale) / 2;
      const baseTopOld = (rect.height - sz.h * oldScale) / 2;
      const worldX = (localX - (baseLeftOld + cam.x)) / oldScale;
      const worldY = (localY - (baseTopOld + cam.y)) / oldScale;
      const baseLeftNew = (rect.width - sz.w * newScale) / 2;
      const baseTopNew = (rect.height - sz.h * newScale) / 2;

      cam.zoom = clamped;
      cam.x = localX - baseLeftNew - worldX * newScale;
      cam.y = localY - baseTopNew - worldY * newScale;
      updateZoomReadout();
    }

    canvasContainer.addEventListener('mousedown', e => {
      if (isCanvasUiTarget(e.target)) return;
      if (sim.viewMode === 'core' && !isCoreCompactCameraActive()) return;
      cam.dragging = true;
      cam.movedDuringDrag = false;
      cam.startX = e.clientX - cam.x;
      cam.startY = e.clientY - cam.y;
    });

    window.addEventListener('mouseup', () => {
      cam.dragging = false;
    });

    canvasContainer.addEventListener('mousemove', e => {
      const { rect } = getSimStageRect();
      cam.mouseX = e.clientX - rect.left;
      cam.mouseY = e.clientY - rect.top;

      const allowCam = sim.viewMode !== 'core' || isCoreCompactCameraActive();
      if (cam.dragging && allowCam) {
        const nx = e.clientX - cam.startX;
        const ny = e.clientY - cam.startY;
        if (Math.hypot(nx - cam.x, ny - cam.y) > 4) cam.movedDuringDrag = true;
        cam.x = nx;
        cam.y = ny;
      }

      const isCore = (sim.viewMode === 'core');
      const sz = getBaseSceneSize();
      const useCam = !isCore || isCoreCompactCameraActive();
      const curZoom = useCam ? cam.zoom : 1.0;
      const curPanX = useCam ? cam.x : 0;
      const curPanY = useCam ? cam.y : 0;
      const scaleFit = Math.min(rect.width / sz.w, rect.height / sz.h) * curZoom;
      const offsetX = (rect.width - sz.w * scaleFit) / 2 + curPanX;
      const offsetY = (rect.height - sz.h * scaleFit) / 2 + curPanY;

      cam.worldX = (cam.mouseX - offsetX) / scaleFit;
      cam.worldY = (cam.mouseY - offsetY) / scaleFit;

      checkHotspotHover(rect);
    });

    canvasContainer.addEventListener('mouseleave', () => {
      tooltipEl.style.display = 'none';
      sim.hoveredHotspot = null;
    });

    // Тач-жесты для 2D-экранов ([СИСТЕМЫ] и компактная [АКТИВНАЯ ЗОНА]):
    // 1 палец — панорама, 2 пальца — pinch-zoom + сдвиг, двойной тап — быстрый зум
    const touchState = {
      active: false,
      mode: null, // 'pan' | 'pinch'
      startX: 0,
      startY: 0,
      panOriginX: 0,
      panOriginY: 0,
      pinchDist: 0,
      pinchZoom: 1,
      pinchMidX: 0,
      pinchMidY: 0,
      lastTapTime: 0,
      lastTapX: 0,
      lastTapY: 0,
      moved: false
    };

    const touchDist = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    const touchMid = (t1, t2) => ({ x: (t1.clientX + t2.clientX) / 2, y: (t1.clientY + t2.clientY) / 2 });

    canvasContainer.addEventListener('touchstart', (e) => {
      if (isCanvasUiTarget(e.target)) return;
      if (sim.viewMode !== 'systems' && !isCoreCompactCameraActive()) return;
      if (e.touches.length === 1) {
        const t = e.touches[0];
        touchState.active = true;
        touchState.mode = 'pan';
        touchState.moved = false;
        cam.movedDuringDrag = false;
        touchState.startX = t.clientX;
        touchState.startY = t.clientY;
        touchState.panOriginX = cam.x;
        touchState.panOriginY = cam.y;
      } else if (e.touches.length === 2) {
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const mid = touchMid(t1, t2);
        touchState.active = true;
        touchState.mode = 'pinch';
        touchState.moved = true;
        cam.movedDuringDrag = true;
        touchState.pinchDist = Math.max(12, touchDist(t1, t2));
        touchState.pinchZoom = cam.zoom;
        touchState.pinchMidX = mid.x;
        touchState.pinchMidY = mid.y;
      }
    }, { passive: false });

    canvasContainer.addEventListener('touchmove', (e) => {
      if (!touchState.active) return;
      if (sim.viewMode !== 'systems' && !isCoreCompactCameraActive()) return;
      if (e.touches.length === 1 && touchState.mode === 'pan') {
        const t = e.touches[0];
        const dx = t.clientX - touchState.startX;
        const dy = t.clientY - touchState.startY;
        if (!touchState.moved && Math.hypot(dx, dy) > 6) {
          touchState.moved = true;
          cam.movedDuringDrag = true;
        }
        if (touchState.moved) {
          e.preventDefault();
          cam.x = touchState.panOriginX + dx;
          cam.y = touchState.panOriginY + dy;
        }
      } else if (e.touches.length === 2) {
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        if (touchState.mode !== 'pinch') {
          const initMid = touchMid(t1, t2);
          touchState.mode = 'pinch';
          touchState.moved = true;
          cam.movedDuringDrag = true;
          touchState.pinchDist = Math.max(12, touchDist(t1, t2));
          touchState.pinchZoom = cam.zoom;
          touchState.pinchMidX = initMid.x;
          touchState.pinchMidY = initMid.y;
          return;
        }
        const dist = Math.max(12, touchDist(t1, t2));
        const mid = touchMid(t1, t2);
        const panDx = mid.x - touchState.pinchMidX;
        const panDy = mid.y - touchState.pinchMidY;
        cam.x += panDx;
        cam.y += panDy;
        const factor = dist / touchState.pinchDist;
        zoomCanvasAtClientPoint(touchState.pinchZoom * factor, mid.x, mid.y);
        touchState.pinchDist = dist;
        touchState.pinchZoom = cam.zoom;
        touchState.pinchMidX = mid.x;
        touchState.pinchMidY = mid.y;
      }
    }, { passive: false });

    canvasContainer.addEventListener('touchend', (e) => {
      if (!touchState.active) return;
      if (e.touches.length === 1) {
        const t = e.touches[0];
        touchState.mode = 'pan';
        touchState.startX = t.clientX;
        touchState.startY = t.clientY;
        touchState.panOriginX = cam.x;
        touchState.panOriginY = cam.y;
        return;
      }
      if (e.touches.length === 0) {
        const wasMoved = touchState.moved;
        touchState.active = false;
        touchState.mode = null;
        if (!wasMoved && e.changedTouches && e.changedTouches.length === 1) {
          const t = e.changedTouches[0];
          const now = Date.now();
          const dtTap = now - touchState.lastTapTime;
          const dTap = Math.hypot(t.clientX - touchState.lastTapX, t.clientY - touchState.lastTapY);
          if (dtTap > 40 && dtTap < 300 && dTap < 28) {
            if (cam.zoom > 1.25) {
              cam.x = 0;
              cam.y = 0;
              cam.zoom = 1.0;
              updateZoomReadout();
            } else {
              zoomCanvasAtClientPoint(1.9, t.clientX, t.clientY);
            }
            touchState.lastTapTime = 0;
          } else {
            touchState.lastTapTime = now;
            touchState.lastTapX = t.clientX;
            touchState.lastTapY = t.clientY;
          }
        }
        setTimeout(() => { cam.movedDuringDrag = false; }, 60);
      }
    });

    canvasContainer.addEventListener('touchcancel', () => {
      touchState.active = false;
      touchState.mode = null;
      cam.movedDuringDrag = false;
    });

    canvasContainer.addEventListener('click', (e) => {
      if (isCanvasUiTarget(e.target)) return;
      if ((sim.viewMode !== 'core' || isCoreCompactCameraActive()) && cam.movedDuringDrag) return;
      const { rect } = getSimStageRect();
      const isCore = (sim.viewMode === 'core');
      const sz = getBaseSceneSize();
      const useCam = !isCore || isCoreCompactCameraActive();
      const curZoom = useCam ? cam.zoom : 1.0;
      const curPanX = useCam ? cam.x : 0;
      const curPanY = useCam ? cam.y : 0;
      const scaleFit = Math.min(rect.width / sz.w, rect.height / sz.h) * curZoom;
      const offsetX = (rect.width - sz.w * scaleFit) / 2 + curPanX;
      const offsetY = (rect.height - sz.h * scaleFit) / 2 + curPanY;
      const wx = (e.clientX - rect.left - offsetX) / scaleFit;
      const wy = (e.clientY - rect.top - offsetY) / scaleFit;

      let targetSpot = null;
      for (let i = activeHotspots.length - 1; i >= 0; i--) {
        const h = activeHotspots[i];
        if (h.r) {
          const dx = wx - h.x;
          const dy = wy - h.y;
          if (dx * dx + dy * dy <= h.r * h.r) {
            targetSpot = h;
            break;
          }
        } else if (wx >= h.x && wx <= h.x + h.w && wy >= h.y && wy <= h.y + h.h) {
          targetSpot = h;
          break;
        }
      }
      if (!targetSpot) targetSpot = sim.hoveredHotspot;

      if (targetSpot) {
        if (typeof targetSpot.onClick === 'function') {
          targetSpot.onClick();
          sound.click(680);
          return;
        }
        if (targetSpot.assemblyId) {
          sim.selectedAssemblyId = targetSpot.assemblyId;
          sound.click(740);
          renderCanvas(0.016);
        }
      }
    });

    canvasContainer.addEventListener('wheel', e => {
      e.preventDefault();
      if (sim.viewMode === '3d' || isCore3DActive()) {
        threeCtrl.zoomWheel(e.deltaY);
        return;
      }
      if (sim.viewMode === 'core' && !isCoreCompactCameraActive()) return;
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      zoomCanvasAtClientPoint(cam.zoom * factor, e.clientX, e.clientY);
    }, { passive: false });

    document.getElementById('btnZoomIn').addEventListener('click', () => {
      if (sim.viewMode === '3d' || isCore3DActive()) {
        threeCtrl.zoomStep(-1);
        return;
      }
      if (sim.viewMode === 'core' && !isCoreCompactCameraActive()) return;
      cam.zoom = Math.min(3.5, cam.zoom * 1.18);
      updateZoomReadout();
    });

    document.getElementById('btnZoomOut').addEventListener('click', () => {
      if (sim.viewMode === '3d' || isCore3DActive()) {
        threeCtrl.zoomStep(1);
        return;
      }
      if (sim.viewMode === 'core' && !isCoreCompactCameraActive()) return;
      cam.zoom = Math.max(0.55, cam.zoom / 1.18);
      updateZoomReadout();
    });

    document.getElementById('btnResetView').addEventListener('click', () => {
      if (sim.viewMode === '3d' || isCore3DActive()) {
        threeCtrl.setPreset('iso');
        return;
      }
      cam.x = 0;
      cam.y = 0;
      cam.zoom = 1.0;
      updateZoomReadout();
    });

    document.getElementById('btnToggleParticles').addEventListener('click', e => {
      sim.showParticles = !sim.showParticles;
      e.currentTarget.classList.toggle('active', sim.showParticles);
    });

    // --- РАЗДЕЛ «ТЕОРИЯ И ИСТОЧНИКИ» (ReactorLab // theory_data.js) ---
    let currentTheoryTab = 'kinetics';
    let lastBrowserVerification = null;
    let expandedVerificationIds = new Set();
    const THEORY_TAB_KEYS = ['kinetics', 'feedbacks', 'poisoning', 'thermohydraulics', 'safety', 'verification', 'sources'];

    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function formatRuNum(val, decimals = 2) {
      const n = Number(val);
      if (!Number.isFinite(n)) return '—';
      const fixed = n.toFixed(decimals);
      const neg = fixed.startsWith('-');
      const absStr = neg ? fixed.slice(1) : fixed;
      const parts = absStr.split('.');
      let intPart = parts[0];
      if (intPart.length >= 5) {
        intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
      }
      const res = parts.length > 1 ? `${intPart},${parts[1]}` : intPart;
      return neg && !/^0(?:,0+)?$/.test(res) ? `\u2212${res}` : res;
    }

    function formatRuSigned(val, decimals = 0) {
      const n = Number(val);
      if (!Number.isFinite(n)) return '—';
      const s = formatRuNum(n, decimals);
      return n > 0 && !s.startsWith('\u2212') && !/^0(?:,0+)?$/.test(s) ? `+${s}` : s;
    }

    function formatMathSubscripts(escapedHtml) {
      if (!escapedHtml) return '';
      const map = {
        'T_нас': 'T<sub>нас</sub>',
        'Q_ПГ': 'Q<sub>ПГ</sub>',
        'Q_ост': 'Q<sub>ост</sub>',
        'P_1': 'P<sub>1</sub>',
        'P₁': 'P<sub>1</sub>',
        'α_m': 'α<sub>m</sub>',
        'C_B': 'C<sub>B</sub>',
        'G_течи': 'G<sub>течи</sub>',
        'G_САОЗ': 'G<sub>САОЗ</sub>',
        'G_ГЕ': 'G<sub>ГЕ</sub>',
        'h_САОЗ': 'h<sub>САОЗ</sub>',
        'h_ГЕ': 'h<sub>ГЕ</sub>',
        'h_см': 'h<sub>см</sub>',
        'T_хол': 'T<sub>хол</sub>',
        'T_вых': 'T<sub>вых</sub>',
        'N_т': 'N<sub>т</sub>',
        'ΔM_факт': 'ΔM<sub>факт</sub>',
        'ΔB_факт': 'ΔB<sub>факт</sub>',
        'ΔU_факт': 'ΔU<sub>факт</sub>'
      };
      return String(escapedHtml).replace(
        /ΔM_факт|ΔB_факт|ΔU_факт|G_САОЗ|G_течи|h_САОЗ|T_нас|T_хол|T_вых|Q_ПГ|Q_ост|G_ГЕ|h_ГЕ|h_см|P_1|P₁|α_m|C_B|N_т/g,
        (m) => map[m] || m
      );
    }

    function isTheoryHash(hashStr) {
      const h = (hashStr || '').trim().toLowerCase();
      return h === '#theory' || h.startsWith('#theory/');
    }

    function parseTheoryTabFromHash(hashStr) {
      const h = (hashStr || '').trim().toLowerCase();
      if (!h.startsWith('#theory/')) return '';
      return h.slice(8).replace(/\/+$/, '');
    }

    function getStatusToneClass(status) {
      if (status === '✔') return 'is-confirmed';
      if (status === '⚠') return 'is-gap';
      if (status === '✔+◇') return 'is-mixed';
      return 'is-model';
    }

    function renderStatusBadge(status, label) {
      if (!status && !label) return '';
      const tone = getStatusToneClass(status);
      const text = label ? `${status ? `${status} ` : ''}${label}` : status;
      return `<span class="theory-status-chip ${tone}">${escapeHtml(text)}</span>`;
    }

    function renderMathInTheory() {
      const el = document.getElementById('modalTheory') || document.getElementById('theoryDrawer');
      if (typeof renderMathInElement === 'function' && el) {
        renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\[', right: '\\]', display: true },
            { left: '\\(', right: '\\)', display: false }
          ],
          throwOnError: false
        });
      }
    }

    function renderSourceCards(list, appLabel) {
      return (list || []).map(src => {
        const tone = getStatusToneClass(src.status);
        const statusText = src.status ? `${src.status} ${src.badge || ''}`.trim() : (src.badge || '');
        const linkHtml = src.url
          ? `<a class="theory-source-url" href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">Открыть ресурс ↗</a>`
          : '';
        return `
          <article class="theory-card theory-source-card">
            <div class="theory-source-top">
              <span class="theory-source-code">${escapeHtml(src.code || 'Источник')}</span>
              ${statusText ? `<span class="theory-status-chip ${tone}">${escapeHtml(statusText)}</span>` : ''}
            </div>
            <p class="theory-source-citation">${escapeHtml(src.citation || src.organization || src.title || '')}${linkHtml ? ` ${linkHtml}` : ''}</p>
            <div class="theory-source-app">
              <strong>${escapeHtml(appLabel)}:</strong> ${escapeHtml(src.application || src.note || '')}
            </div>
          </article>`;
      }).join('');
    }

    function runBrowserVerificationChecks() {
      const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      const s = window.sim;
      const NC = window.NUCLEAR_CONSTANTS;
      const resultsById = {};
      if (!s || !NC || typeof window.stepPhysics !== 'function' || typeof window.resetPhysicsToNominal !== 'function') {
        return { elapsedMs: 0, passedCount: 0, totalChecks: 11, benchmarkOk: false, resultsById, error: 'Физический движок не загружен.' };
      }

      const simSnap = JSON.parse(JSON.stringify(s));
      const assembliesSnap = Array.isArray(window.coreAssemblies) ? JSON.parse(JSON.stringify(window.coreAssemblies)) : null;
      const prevSilent = window.__reactorlabSilentTest;
      const prevRefresh = window.refreshControlsPanel;
      const advance = (sec, dt = 0.05) => {
        const steps = Math.round(sec / dt);
        for (let i = 0; i < steps; i++) window.stepPhysics(dt);
      };
      const record = (id, ok, measured, trace, note) => {
        resultsById[id] = {
          ok: Boolean(ok),
          measured,
          trace: Array.isArray(trace) ? trace : [],
          note: note || ''
        };
      };

      window.__reactorlabSilentTest = true;
      window.refreshControlsPanel = null;
      try {
        // 1. IAPWS-IF97 и номинал (30 с)
        try {
          window.resetPhysicsToNominal(s);
          const ts2 = window.calcSaturationTempC(7.0);
          const ts1 = window.calcSaturationTempC(16.2);
          advance(30, 0.05);
          const driftP = Math.abs(s.primaryPressureMPa - 16.2) / 16.2 * 100;
          const driftQ = Math.abs((s.sgHeatMW || 0) - 3200.0) / 3200.0 * 100;
          const ok = Math.abs(ts2 - 285.83) < 0.05 && Math.abs(ts1 - 348.36) < 0.05 && driftP <= 1.0 && driftQ <= 1.0;
          record(
            'iapws_nominal',
            ok,
            `T_нас: ${formatRuNum(ts2, 2)} / ${formatRuNum(ts1, 2)}\u00A0°C; дрейф P_1 ${formatRuNum(driftP, 2)}\u00A0%, Q_ПГ ${formatRuNum(driftQ, 2)}\u00A0%`,
            [
              `calcSaturationTempC(7,0 МПа) = ${formatRuNum(ts2, 2)}\u00A0°C (эталон 285,83\u00A0°C); calcSaturationTempC(16,2 МПа) = ${formatRuNum(ts1, 2)}\u00A0°C (эталон 348,36\u00A0°C).`,
              `Через 600 шагов (30\u00A0с): P_1 = ${formatRuNum(s.primaryPressureMPa, 2)}\u00A0МПа (дрейф ${formatRuNum(driftP, 2)}\u00A0%), Q_ПГ = ${formatRuNum(s.sgHeatMW || 0, 1)}\u00A0МВт (дрейф ${formatRuNum(driftQ, 2)}\u00A0%), допуск ≤\u00A01,00\u00A0%.`
            ]
          );
        } catch (e) { record('iapws_nominal', false, 'Ошибка', [String(e.message || e)], e.message); }

        // 2. Остаточное тепловыделение vs Вэй–Вигнер (10 с .. 72 ч)
        try {
          const d = NC.DECAY_HEAT;
          const tOp = 365 * 86400;
          const pts = [
            [10, '10\u00A0с'],
            [60, '1\u00A0мин'],
            [600, '10\u00A0мин'],
            [3600, '1\u00A0ч'],
            [28800, '8\u00A0ч'],
            [86400, '24\u00A0ч'],
            [259200, '72\u00A0ч']
          ];
          let maxErr = 0;
          let maxLabel = '';
          let maxExpMW = 0;
          let maxWwMW = 0;
          for (const [t, label] of pts) {
            const expMW = d.FRACTIONS.reduce((acc, f, i) => acc + f * d.NOMINAL_MW * Math.exp(-d.LAMBDAS[i] * t), 0);
            const wwMW = 3200 * 0.066 * (Math.pow(t, -0.2) - Math.pow(t + tOp, -0.2));
            const err = Math.abs(expMW - wwMW) / wwMW * 100;
            if (err > maxErr) {
              maxErr = err;
              maxLabel = label;
              maxExpMW = expMW;
              maxWwMW = wwMW;
            }
          }
          record(
            'way_wigner',
            maxErr <= 8.0,
            `макс. откл. ${formatRuNum(maxErr, 2)}\u00A0%`,
            [
              'Проверены 7 точек от 10\u00A0с до 72\u00A0ч после года работы на 3200\u00A0МВт.',
              `Наибольшее расхождение в точке ${maxLabel}: модель ${formatRuNum(maxExpMW, 2)}\u00A0МВт vs Вэй–Вигнер ${formatRuNum(maxWwMW, 2)}\u00A0МВт (${formatRuNum(maxErr, 2)}\u00A0%, допуск ≤\u00A08,00\u00A0%).`
            ]
          );
        } catch (e) { record('way_wigner', false, 'Ошибка', [String(e.message || e)], e.message); }

        // 3. Йодная яма (Xe-135) после АЗ-1
        try {
          const x = NC.XENON_CONSTANTS;
          const wI = x.YIELD_IODINE / (x.YIELD_IODINE + x.YIELD_XENON);
          let iRel = 1.0;
          let xeRel = 1.0;
          let maxXe = 1.0;
          let maxT = 0;
          const dt = 20;
          for (let t = dt; t <= 24 * 3600; t += dt) {
            const dI = -x.LAMBDA_IODINE * iRel;
            const dXe = x.LAMBDA_XENON * ((1 + x.BURNUP_RATIO) * wI * iRel - xeRel);
            iRel += dI * dt;
            xeRel += dXe * dt;
            if (xeRel > maxXe) { maxXe = xeRel; maxT = t; }
          }
          const rhoRel = -(maxXe - 1.0) * x.NOMINAL_POISONING_PCM;
          const rhoFull = -maxXe * x.NOMINAL_POISONING_PCM;
          const ok = Math.abs(rhoRel - (-1570)) < 45 && Math.abs(rhoFull - (-4420)) < 65;
          record(
            'iodine_pit',
            ok,
            `${formatRuNum(Math.round(rhoRel), 0)} / ${formatRuNum(Math.round(rhoFull), 0)}\u00A0pcm (${formatRuNum(maxT / 3600, 1)}\u00A0ч)`,
            [
              `Максимум относительной концентрации Xe-135: x = ${formatRuNum(maxXe, 3)} через ${formatRuNum(maxT / 3600, 2)}\u00A0ч после АЗ-1.`,
              `Провал реактивности от номинала: ${formatRuNum(Math.round(rhoRel), 0)}\u00A0pcm (ориентир \u22121570 ± 45\u00A0pcm); полное отравление: ${formatRuNum(Math.round(rhoFull), 0)}\u00A0pcm (ориентир \u22124420 ± 65\u00A0pcm).`
            ]
          );
        } catch (e) { record('iodine_pit', false, 'Ошибка', [String(e.message || e)], e.message); }

        // 4. Расхолаживание после АЗ-1 (+8 ч + 30 с)
        try {
          window.resetPhysicsToNominal(s);
          window.triggerAZ1('Проверка');
          advance(5, 0.05);
          window.applyTimeSkip('8h');
          advance(30, 0.05);
          const ok = s.pressurizerLevelM >= 4.6 && s.primaryPressureMPa >= 13.5 && s.primaryPressureMPa <= 16.5 && !s.saozActive && !s.eccsSignal;
          record(
            'az1_cooldown',
            ok,
            `КД ${formatRuNum(s.pressurizerLevelM, 2)}\u00A0м; P_1 ${formatRuNum(s.primaryPressureMPa, 2)}\u00A0МПа`,
            [
              `После АЗ-1 + 5\u00A0с + переход +8\u00A0ч + 30\u00A0с: T_вых = ${formatRuNum(s.coreOutletTempC, 1)}\u00A0°C, уровень КД = ${formatRuNum(s.pressurizerLevelM, 2)}\u00A0м (норма ≥\u00A04,60\u00A0м).`,
              `Давление P_1 = ${formatRuNum(s.primaryPressureMPa, 2)}\u00A0МПа (норма 13,5–16,5\u00A0МПа); сигнал САОЗ = ${s.eccsSignal || s.saozActive ? 'сработал' : 'нет'}.`
            ]
          );
        } catch (e) { record('az1_cooldown', false, 'Ошибка', [String(e.message || e)], e.message); }

        // 5 & 6. Баланс массы, бора и внутренней энергии (течь Ду 200, 30 → 50 с)
        try {
          const L = NC.LOCA;
          window.resetPhysicsToNominal(s);
          window.startLoca(L.BREAK_D_SCENARIO_M);
          advance(30, 0.05);
          const m0 = s.primaryMixMassKg;
          const b0 = s.primaryBoronMassG;
          const u0 = s.primaryMixEnergyKJ;
          const hEccs = 4.18 * L.ECCS_WATER_T_C + 0.0011 * L.ECCS_WATER_T_C * L.ECCS_WATER_T_C;
          const hGe = 4.18 * L.GE_WATER_T_C + 0.0011 * L.GE_WATER_T_C * L.GE_WATER_T_C;
          let rhsM = 0; let rhsB = 0; let rhsU = 0;
          const dt = 0.01;
          for (let i = 0; i < 2000; i++) {
            const hMix0 = s.primaryMixH;
            const cPrev = s.boronConc;
            window.stepPhysics(dt);
            const pumped = (s.hpFlowKgS || 0) + (s.lpFlowKgS || 0);
            const ge = s.geFlowKgS || 0;
            const brk = s.breakFlowKgS || 0;
            rhsM += (pumped + ge - brk) * dt;
            rhsB += ((pumped + ge) * L.ECCS_BORON_G_KG - brk * cPrev) * dt;
            rhsU += ((s.thermalPowerMW - (s.sgHeatMW || 0)) * 1000 + pumped * hEccs + ge * hGe - brk * hMix0) * dt;
          }
          const dM = s.primaryMixMassKg - m0;
          const dB = s.primaryBoronMassG - b0;
          const errM = Math.abs(dM - rhsM);
          const errB = Math.abs(dB - rhsB);
          const dU = s.primaryMixEnergyKJ - u0;
          const errU = Math.abs(dU - rhsU);
          const errUPct = Math.abs(dU) > 1 ? (errU / Math.abs(dU)) * 100 : 0;
          record(
            'loca_mass_boron',
            s.primarySaturated && errM < 1.0 && errB < 10.0,
            `ΔM ${formatRuNum(errM, 2)}\u00A0кг; ΔB ${formatRuNum(errB, 2)}\u00A0г`,
            [
              `За 20\u00A0с течи Ду\u00A0200 (2000 шагов по 0,01\u00A0с): ΔM_факт = ${formatRuNum(dM, 2)}\u00A0кг vs интеграл расходов ${formatRuNum(rhsM, 2)}\u00A0кг (невязка ${formatRuNum(errM, 2)}\u00A0кг, допуск <\u00A01,00\u00A0кг).`,
              `Баланс борной кислоты: ΔB_факт = ${formatRuNum(dB, 1)}\u00A0г vs интеграл ${formatRuNum(rhsB, 1)}\u00A0г (невязка ${formatRuNum(errB, 2)}\u00A0г, допуск <\u00A010,00\u00A0г).`
            ]
          );
          record(
            'loca_energy',
            s.primarySaturated && errUPct < 0.05,
            `ΔU ${formatRuNum(Math.round(errU), 0)}\u00A0кДж (${formatRuNum(errUPct, 4)}\u00A0%)`,
            [
              `В том же 20-секундном окне насыщенного 1-го контура: ΔU_факт = ${formatRuNum(dU / 1000, 1)}\u00A0МДж vs интеграл потоков энергии ${formatRuNum(rhsU / 1000, 1)}\u00A0МДж.`,
              `Абсолютная невязка: ${formatRuNum(Math.round(errU), 0)}\u00A0кДж (${formatRuNum(errUPct, 4)}\u00A0% от |ΔU|, допуск <\u00A00,05\u00A0%).`
            ]
          );
        } catch (e) {
          record('loca_mass_boron', false, 'Ошибка', [String(e.message || e)], e.message);
          record('loca_energy', false, 'Ошибка', [String(e.message || e)], e.message);
        }

        // 7. Частота сети ОРУ и выбег ротора турбины
        try {
          window.resetPhysicsToNominal(s);
          window.triggerAZ1('Проверка');
          advance(20, 0.05);
          const ok = s.gridFreqHz === 50.0 && !s.generatorConnected && s.turbineRpm > 2850;
          record(
            'grid_vs_rotor',
            ok,
            `сеть ${formatRuNum(s.gridFreqHz, 2)}\u00A0Гц; ${formatRuNum(Math.round(s.turbineRpm), 0)}\u00A0об/мин`,
            [
              `Через 20\u00A0с (400 шагов) после АЗ-1: генератор = ${s.generatorConnected ? 'включён' : 'отключён'}, частота сети ОРУ = ${formatRuNum(s.gridFreqHz, 2)}\u00A0Гц (норма 50,00\u00A0Гц).`,
              `Обороты ротора турбины = ${formatRuNum(Math.round(s.turbineRpm), 0)}\u00A0об/мин (выбег плавный, порог >\u00A02850\u00A0об/мин).`
            ]
          );
        } catch (e) { record('grid_vs_rotor', false, 'Ошибка', [String(e.message || e)], e.message); }

        // 8. Устойчивость остаточного тепла после +8 ч
        try {
          window.resetPhysicsToNominal(s);
          window.triggerAZ1('Проверка');
          advance(5, 0.05);
          window.applyTimeSkip('8h');
          const q0 = s.decayHeatMW;
          advance(10, 0.05);
          const diff = Math.abs(s.decayHeatMW - q0);
          record(
            'decay_shelf',
            diff < 0.05,
            `${formatRuNum(q0, 2)} → ${formatRuNum(s.decayHeatMW, 2)}\u00A0МВт`,
            [
              `Сразу после перехода +8\u00A0ч: Q_ост = ${formatRuNum(q0, 2)}\u00A0МВт; через 10\u00A0с (200 шагов): Q_ост = ${formatRuNum(s.decayHeatMW, 2)}\u00A0МВт.`,
              `Изменение за 10\u00A0с: |ΔQ| = ${formatRuNum(diff, 4)}\u00A0МВт (допуск <\u00A00,05\u00A0МВт).`
            ]
          );
        } catch (e) { record('decay_shelf', false, 'Ошибка', [String(e.message || e)], e.message); }

        // 9. Эффект замедлителя α_m(ρ, C_B)
        try {
          const r62 = window.calcModeratorReactivityPcm(195, 6.2, 140);
          const r16 = window.calcModeratorReactivityPcm(195, 16.0, 140);
          const ok = r62 > 1500 && r62 < 3000 && r16 > 500 && r16 < r62 * 0.7;
          record(
            'alpha_mod',
            ok,
            `${formatRuSigned(Math.round(r62), 0)} / ${formatRuSigned(Math.round(r16), 0)}\u00A0pcm`,
            [
              `При T = 195\u00A0°C и боре C_B = 6,2\u00A0г/кг: вклад расхолаживания = ${formatRuSigned(Math.round(r62), 0)}\u00A0pcm (интервал 1500–3000\u00A0pcm).`,
              `При повышении бора до C_B = 16,0\u00A0г/кг: вклад снизился до ${formatRuSigned(Math.round(r16), 0)}\u00A0pcm (ослабление в ${formatRuNum(r62 / Math.max(1, r16), 2)}\u00A0раза).`
            ]
          );
        } catch (e) { record('alpha_mod', false, 'Ошибка', [String(e.message || e)], e.message); }

        // 10. Блокировки НП-082-07
        try {
          window.resetPhysicsToNominal(s);
          s.armEnabled = false;
          const p0 = s.group10Pos;
          const step1 = window.requestRodStepUp(s);
          const pAfterStep1 = s.group10Pos;
          advance(1.5, 0.05);
          const step2 = window.requestRodStepUp(s);
          window.triggerAZ1('Проверка');
          advance(5, 0.05);
          const earlyUnlatch = window.unlatchAz1(s);
          const c1 = window.confirmAz1CauseCleared(s);
          const c2 = window.runAz1SafetyDiagnostic(s);
          const c3 = window.unlatchAz1(s);
          const blockedPlus = !window.requestRodStepUp(s);
          const ok = step1 && !step2 && Math.abs(s.group10Pos) < 5 && !earlyUnlatch && c1 && c2 && c3 && blockedPlus && p0 > 0;
          record(
            'np082_interlocks',
            ok,
            ok ? 'шаг, пауза и возврат в норме' : 'сбой блокировки',
            [
              `Шаг вверх с ${formatRuNum(p0, 2)}\u00A0% → ${formatRuNum(pAfterStep1, 2)}\u00A0% (${step1 ? 'выполнен' : 'ошибка'}); повторный шаг через 1,5\u00A0с: ${step2 ? 'не заблокирован' : 'заблокирован паузой 2,5\u00A0с'}.`,
              `После АЗ-1: ранний сброс = ${earlyUnlatch ? 'не заблокирован' : 'заблокирован'}; шаги 1→2→3 = ${c1 && c2 && c3 ? 'пройдены' : 'сбой'}; ввод +ρ при опущенных АЗ = ${blockedPlus ? 'заблокирован' : 'не заблокирован'}.`
            ]
          );
        } catch (e) { record('np082_interlocks', false, 'Ошибка', [String(e.message || e)], e.message); }

        // 11. Аварийные и крайние режимы
        try {
          window.resetPhysicsToNominal(s);
          window.startBlackout();
          const bTrip = s.az1Tripped && s.spotActive;
          window.applyTimeSkip('8h');
          advance(5, 0.05);
          const bP1 = s.primaryPressureMPa;
          const bKd = s.pressurizerLevelM;
          const bSat = Boolean(s.primarySaturated);
          const bOk = bTrip && !bSat && bP1 > 11.0 && bKd > 1.5;

          window.resetPhysicsToNominal(s);
          s.criticalBoronConc = 0.50;
          s.boronConc = 0.50;
          window.syncPrimaryMassAndBoron(s);
          window.triggerAZ1('Проверка');
          window.applyTimeSkip('1m');
          const borVal = s.boronConc;
          const borRho = s.rhoTotal;
          const borOk = borVal >= 16.0 && borRho < -1000;

          window.resetPhysicsToNominal(s);
          window.startLoca(NC.LOCA.BREAK_D_SCENARIO_M);
          s.primarySaturated = true;
          s.primaryMixMassKg = 20000;
          s.primaryMassKg = 20000;
          s.primaryMixEnergyKJ = 20000 * 1100;
          s.primaryMixH = 1200;
          s.primaryPressureMPa = 2.0;
          s.geWaterM3 = 0;
          s.eccsSignal = true;
          s.eccsManualStart = false;
          s.acPower = false;
          s.spotActive = false;
          window.stepPhysics(0.02);
          const dryBreak = s.breakFlowKgS;
          const dryOk = dryBreak === 0;
          record(
            'edge_cases',
            bOk && borOk && dryOk,
            bOk && borOk && dryOk ? 'обест., бор 16\u00A0г/кг, 20\u00A0т — ОК' : 'нарушение предела',
            [
              `Обесточивание + 8\u00A0ч: АЗ-1 = ${bTrip ? 'да' : 'нет'}, СПОТ = да, P_1 = ${formatRuNum(bP1, 2)}\u00A0МПа, КД = ${formatRuNum(bKd, 2)}\u00A0м, вскипание = ${bSat ? 'да' : 'нет'}.`,
              `Конец кампании (бор 0,50\u00A0г/кг) + АЗ-1 + 1\u00A0мес: стояночный бор = ${formatRuNum(borVal, 2)}\u00A0г/кг, реактивность = ${formatRuSigned(Math.round(borRho), 0)}\u00A0pcm.`,
              `Течь на нижней границе массы 1К (20\u00A0т): G_течи = ${formatRuNum(dryBreak, 2)}\u00A0кг/с (фантомного уноса нет).`
            ]
          );
        } catch (e) { record('edge_cases', false, 'Ошибка', [String(e.message || e)], e.message); }

        // 12. Методический ориентир V1000CT-1 (качественный)
        try {
          window.resetPhysicsToNominal(s);
          s.thermalPowerMW = 880.0;
          s.neutronFlux = 0.275;
          s.precursors = 0.275;
          s.delayedPrecursors = NC.DELAYED_GROUPS.map(() => 0.275);
          s.precursorsSynced = 0.275;
          s.decayHeatMW = 215.0 * 0.275;
          s.decayGroups = NC.DECAY_HEAT.FRACTIONS.map(f => f * s.decayHeatMW);
          s.decaySynced = s.decayHeatMW;
          s.iodine135 = 0.275;
          s.xenon135 = ((1 + 2.57) * 0.275) / (1 + 2.57 * 0.275);
          s.armEnabled = false;
          s.group10Pos = 50.0;
          s.groups1to9Pos = 100.0;
          s.turbineValvePct = 27.5;
          s.feedwaterFlowPct = 50.0;
          s.coreInletTempC = 282.0;
          s.coreOutletTempC = 293.4;
          s.fuelTempC = 287.7 + 0.275 * 366.45;
          s.steamHeaderPressMPa = 6.30;
          s.steamTempC = window.calcSaturationTempC(6.30);
          s.primaryPressureMPa = 15.8;
          s.pressurizerLevelM = window.calcTargetKdLevelM(287.7);
          s.loops[0] = { id: 1, pumpOn: true, rpm: 1000, flowPct: 100, tHot: 293.4, tCold: 282.0, sgLevelM: 2.70, sgPressMPa: 6.30 };
          s.loops[1] = { id: 2, pumpOn: true, rpm: 1000, flowPct: 100, tHot: 293.4, tCold: 282.0, sgLevelM: 2.70, sgPressMPa: 6.30 };
          s.loops[2] = { id: 3, pumpOn: false, rpm: 0, flowPct: 7.0, tHot: 279.0, tCold: 275.0, sgLevelM: 2.70, sgPressMPa: 6.30 };
          s.loops[3] = { id: 4, pumpOn: true, rpm: 1000, flowPct: 100, tHot: 293.4, tCold: 282.0, sgLevelM: 2.70, sgPressMPa: 6.30 };
          const otherRho = (s.group10Pos - 72.4) * NC.FEEDBACKS.ROD_WORTH_G10
            - (s.fuelTempC - 680.0) * Math.abs(NC.FEEDBACKS.ALPHA_DOPPLER)
            - (s.xenon135 - 1.0) * NC.FEEDBACKS.XENON_WORTH_FACTOR;
          s.boronConc = window.solveCriticalBoron(6.20, 287.7, 50, otherRho);
          window.syncPrimaryMassAndBoron(s);
          s.loops[2].pumpOn = true;
          let pMax = 880.0;
          for (let i = 0; i < 600; i++) {
            window.stepPhysics(0.05);
            if (s.thermalPowerMW > pMax) pMax = s.thermalPowerMW;
          }
          const ok = !s.az1Tripped && pMax > 880.0 && Number.isFinite(s.thermalPowerMW) && s.thermalPowerMW < 1600;
          record(
            'v1000ct1',
            ok,
            `880 → ${formatRuNum(Math.round(pMax), 0)} → ${formatRuNum(Math.round(s.thermalPowerMW), 0)}\u00A0МВт`,
            [
              'Старт: 3\u00A0ГЦНА, N_т = 880\u00A0МВт (27,5\u00A0%), 3-я петля на ЕЦ (T_хол = 275\u00A0°C) → пуск ГЦНА-3.',
              `За 30\u00A0с (600 шагов): пик мощности = ${formatRuNum(Math.round(pMax), 0)}\u00A0МВт, установилось = ${formatRuNum(Math.round(s.thermalPowerMW), 0)}\u00A0МВт, АЗ-1 = ${s.az1Tripped ? 'сработала' : 'не сработала'}.`
            ]
          );
        } catch (e) { record('v1000ct1', false, 'Ошибка', [String(e.message || e)], e.message); }
      } finally {
        Object.keys(s).forEach((k) => {
          if (!Object.prototype.hasOwnProperty.call(simSnap, k)) delete s[k];
        });
        Object.assign(s, simSnap);
        if (assembliesSnap && Array.isArray(window.coreAssemblies)) {
          window.coreAssemblies.length = 0;
          assembliesSnap.forEach((a) => window.coreAssemblies.push(a));
        }
        window.__reactorlabSilentTest = prevSilent;
        window.refreshControlsPanel = prevRefresh;
      }

      const elapsedMs = Math.max(1, Math.round(((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0));
      const checkIds = ['iapws_nominal', 'way_wigner', 'iodine_pit', 'az1_cooldown', 'loca_mass_boron', 'loca_energy', 'grid_vs_rotor', 'decay_shelf', 'alpha_mod', 'np082_interlocks', 'edge_cases'];
      const passedCount = checkIds.reduce((n, id) => n + (resultsById[id] && resultsById[id].ok ? 1 : 0), 0);
      const benchmarkOk = Boolean(resultsById.v1000ct1 && resultsById.v1000ct1.ok);
      return { elapsedMs, passedCount, totalChecks: checkIds.length, benchmarkOk, resultsById };
    }

    function renderTheorySection(tabKey) {
      const contentEl = document.getElementById('theoryDrawerContent');
      if (!contentEl) return;

      if (tabKey === 'verification') {
        const ver = (window.REACTOR_THEORY && window.REACTOR_THEORY.verification) || {};
        const meta = (window.REACTOR_THEORY && window.REACTOR_THEORY.meta) || {};
        const comp = ver.competencies || {};
        const checks = ver.checks || [];
        const log = ver.changelog || [];
        const run = lastBrowserVerification;

        const renderList = (arr, withMath = false) => (arr || [])
          .map(item => `<li>${withMath ? formatMathSubscripts(escapeHtml(item)) : escapeHtml(item)}</li>`)
          .join('');
        let statusTone = 'pending';
        let statusText = 'В этой сессии проверка ещё не запускалась.';
        let showJumpBtn = false;
        if (run && run.error) {
          statusTone = 'fail';
          statusText = run.error;
        } else if (run) {
          const allOk = run.passedCount === run.totalChecks;
          statusTone = allOk ? 'ok' : 'fail';
          statusText = `${run.passedCount} из ${run.totalChecks} проверок пройдено в браузере за ${run.elapsedMs}\u00A0мс (+ 1 ориентир ◇).`;
          showJumpBtn = true;
        }

        const repoBase = (meta.repoUrl || 'https://github.com/tima0011/vver-1200-simulator').replace(/\/+$/, '');
        const allExpanded = checks.length > 0 && checks.every(ch => expandedVerificationIds.has(ch.id));

        const checksRows = checks.map(ch => {
          const res = run && run.resultsById ? run.resultsById[ch.id] : null;
          const isBench = ch.kind === 'benchmark';
          const isExpanded = expandedVerificationIds.has(ch.id);
          let measured = '—';
          let chipClass = isBench ? 'is-model' : 'is-pending';
          let chipText = isBench ? 'Ориентир ◇' : 'Ожидает';
          if (res) {
            measured = res.measured || '—';
            if (isBench) {
              chipClass = res.ok ? 'is-model' : 'is-fail';
              chipText = res.ok ? 'Ориентир ◇' : 'Сбой';
            } else {
              chipClass = res.ok ? 'is-confirmed' : 'is-fail';
              chipText = res.ok ? 'Пройдено' : 'Ошибка';
            }
          }
          const traceHtml = (res && res.trace && res.trace.length)
            ? `<ul class="theory-ver-trace-list">${res.trace.map(line => `<li>${formatMathSubscripts(escapeHtml(line))}</li>`).join('')}</ul>`
            : `<span class="theory-ver-trace-empty">Ещё не запускалось — нажмите «Запустить проверку» выше, чтобы увидеть числа, посчитанные в вашем браузере.</span>`;
          const codeLinksHtml = `<span class="theory-ver-proof-links"><a class="theory-source-url" href="${escapeHtml(repoBase)}/blob/main/physics_engine.js" target="_blank" rel="noopener noreferrer">physics_engine.js ↗</a><a class="theory-source-url" href="${escapeHtml(repoBase)}/blob/main/tests/verify_physics.mjs" target="_blank" rel="noopener noreferrer">tests/verify_physics.mjs ↗</a></span>`;
          return `
            <tr class="theory-ver-main-row${isExpanded ? ' is-open' : ''}" data-check-id="${escapeHtml(ch.id)}">
              <td class="theory-param-sym">
                <button type="button" class="theory-ver-expand-btn" data-toggle-proof="${escapeHtml(ch.id)}" aria-expanded="${isExpanded ? 'true' : 'false'}" aria-controls="proof-${escapeHtml(ch.id)}">
                  <span class="theory-ver-caret" aria-hidden="true">${isExpanded ? '▾' : '▸'}</span>
                  <span class="theory-ver-name-text">${formatMathSubscripts(escapeHtml(ch.name))}</span>
                </button>
              </td>
              <td class="theory-param-val">${formatMathSubscripts(escapeHtml(measured))}</td>
              <td class="theory-param-desc">${formatMathSubscripts(escapeHtml(ch.criterion || ''))}</td>
              <td class="theory-ver-status-cell"><span class="theory-status-chip theory-status-chip--inline ${chipClass}">${escapeHtml(chipText)}</span></td>
            </tr>
            <tr class="theory-ver-proof-row" id="proof-${escapeHtml(ch.id)}" data-proof-for="${escapeHtml(ch.id)}"${isExpanded ? '' : ' hidden'}>
              <td colspan="4">
                <div class="theory-ver-proof-box">
                  <div class="theory-ver-proof-row-item"><strong>Входные данные и шаги:</strong> ${formatMathSubscripts(escapeHtml(ch.inputs || ''))}</div>
                  <div class="theory-ver-proof-row-item"><strong>Ход расчёта (этот прогон):</strong> ${traceHtml}</div>
                  <div class="theory-ver-proof-row-item"><strong>Как проверить самому:</strong> ${formatMathSubscripts(escapeHtml(ch.howToVerify || ''))} ${codeLinksHtml}</div>
                </div>
              </td>
            </tr>`;
        }).join('');

        const logItems = log.map(entry => `
          <article class="theory-card theory-ver-log-card">
            <div class="theory-eq-head">
              <div class="theory-card-header">Версия ${escapeHtml(entry.version)} · ${escapeHtml(entry.date)}</div>
              <span class="theory-status-chip is-model">${escapeHtml(entry.tag || 'Обновление')}</span>
            </div>
            <ul class="theory-ver-list">${renderList(entry.items, true)}</ul>
          </article>`).join('');

        contentEl.innerHTML = `
          <div class="theory-ver-runner">
            <div class="theory-ver-runner-head">
              <div class="theory-lead-text">
                <h2 class="theory-lead-title">Самопроверка расчётной модели</h2>
                <p class="theory-lead-desc">${escapeHtml(ver.summary || '')}</p>
              </div>
              <div class="theory-ver-runner-actions">
                <button type="button" id="btnRunBrowserChecks" class="theory-run-btn">${run ? '↻ Запустить ещё раз' : '▶ Запустить проверку'}</button>
                <span class="theory-status-chip is-pending">v${escapeHtml(meta.version || '6.1.7')}</span>
                ${meta.repoUrl ? `<a class="theory-repo-link" href="${escapeHtml(meta.repoUrl)}" target="_blank" rel="noopener noreferrer">Код на GitHub (MIT) ↗</a>` : ''}
              </div>
            </div>
            <div class="theory-ver-status-bar is-${statusTone}" role="status" aria-live="polite">
              <span>${escapeHtml(statusText)}</span>
              ${showJumpBtn ? '<button type="button" id="btnJumpToProofTable" class="theory-ver-jump-btn">К протоколу ↓</button>' : ''}
            </div>
          </div>

          <section class="theory-source-group" aria-labelledby="theoryCompHead">
            <h3 class="theory-block-title" id="theoryCompHead">1. Границы применимости (подход МАГАТЭ)</h3>
            <div class="theory-comp-grid">
              <article class="theory-card theory-comp-card is-sim">
                <div class="theory-card-header">${escapeHtml(comp.simulatorTitle || 'Что показывает учебная модель')}</div>
                <ul class="theory-ver-list">${renderList(comp.simulatorItems)}</ul>
              </article>
              <article class="theory-card theory-comp-card is-lab">
                <div class="theory-card-header">${escapeHtml(comp.labTitle || 'Чего модель не заменяет')}</div>
                <ul class="theory-ver-list">${renderList(comp.labItems)}</ul>
              </article>
            </div>
          </section>

          <section class="theory-source-group" aria-labelledby="theoryChecksHead">
            <div class="theory-ver-table-head">
              <h3 class="theory-block-title" id="theoryChecksHead">2. Протокол проверок расчётной модели</h3>
              <div class="theory-legend" aria-label="Обозначения статусов">
                <button type="button" id="btnToggleAllProofs" class="theory-ver-toggle-all">${allExpanded ? 'Свернуть ход расчёта' : 'Раскрыть ход расчёта'}</button>
                <span class="theory-legend-label">Обозначения:</span>
                <span class="theory-status-chip is-pending">Ожидает запуска</span>
                <span class="theory-status-chip is-confirmed">Пройдено</span>
                <span class="theory-status-chip is-model">Ориентир ◇ — без табличной сверки</span>
              </div>
            </div>
            <p class="theory-ver-helper">Нажмите на любую проверку в таблице, чтобы увидеть входные данные, живые числа расчёта и способ самостоятельной проверки.</p>
            <div class="theory-table-card">
              <table class="theory-params-table theory-ver-table">
                <thead>
                  <tr>
                    <th class="theory-col-sym">Проверка</th>
                    <th class="theory-col-val">Измерено</th>
                    <th class="theory-col-desc">Критерий</th>
                    <th class="theory-ver-col-status">Статус</th>
                  </tr>
                </thead>
                <tbody>${checksRows}</tbody>
              </table>
            </div>
          </section>

          <details class="theory-ver-details">
            <summary>3. Независимый запуск в терминале (14 тестов) и журнал версий</summary>
            <div class="theory-ver-details-body">
              <p class="theory-ver-cmd">Полный пакет в терминале разбивает балансы и регрессионные сценарии на 14 отдельных проверок (<code>tests/verify_physics.mjs</code>).</p>
              <ol class="theory-ver-steps">
                <li>Установите Node.js (LTS) и скачайте репозиторий: <code>git clone ${escapeHtml(repoBase)}.git</code></li>
                <li>Перейдите в папку проекта: <code>cd vver-1200-simulator</code></li>
                <li>Запустите полный набор из 14 проверок: <code>${escapeHtml(ver.command || 'node tests/verify_physics.mjs')}</code></li>
              </ol>
              <div class="theory-eq-list">${logItems}</div>
            </div>
          </details>
        `;
        const runBtn = document.getElementById('btnRunBrowserChecks');
        if (runBtn) {
          runBtn.addEventListener('click', () => {
            lastBrowserVerification = runBrowserVerificationChecks();
            renderTheorySection('verification');
            if (typeof sound !== 'undefined' && sound && typeof sound.click === 'function') sound.click(660);
          });
        }
        const jumpBtn = document.getElementById('btnJumpToProofTable');
        if (jumpBtn) {
          jumpBtn.addEventListener('click', () => {
            const target = document.getElementById('theoryChecksHead');
            if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        }
        const syncToggleAllLabel = () => {
          const toggleAllBtn = document.getElementById('btnToggleAllProofs');
          if (!toggleAllBtn) return;
          const everyOpen = checks.length > 0 && checks.every(ch => expandedVerificationIds.has(ch.id));
          toggleAllBtn.textContent = everyOpen ? 'Свернуть ход расчёта' : 'Раскрыть ход расчёта';
        };
        contentEl.querySelectorAll('.theory-ver-expand-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-toggle-proof');
            if (!id) return;
            const willOpen = !expandedVerificationIds.has(id);
            if (willOpen) expandedVerificationIds.add(id);
            else expandedVerificationIds.delete(id);
            btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            const caret = btn.querySelector('.theory-ver-caret');
            if (caret) caret.textContent = willOpen ? '▾' : '▸';
            const mainRow = btn.closest('.theory-ver-main-row');
            if (mainRow) mainRow.classList.toggle('is-open', willOpen);
            const proofRow = document.getElementById(`proof-${id}`);
            if (proofRow) proofRow.hidden = !willOpen;
            syncToggleAllLabel();
          });
        });
        const toggleAllBtn = document.getElementById('btnToggleAllProofs');
        if (toggleAllBtn) {
          toggleAllBtn.addEventListener('click', () => {
            const shouldOpen = !(checks.length > 0 && checks.every(ch => expandedVerificationIds.has(ch.id)));
            checks.forEach(ch => {
              if (shouldOpen) expandedVerificationIds.add(ch.id);
              else expandedVerificationIds.delete(ch.id);
              const proofRow = document.getElementById(`proof-${ch.id}`);
              if (proofRow) proofRow.hidden = !shouldOpen;
              const btn = contentEl.querySelector(`.theory-ver-expand-btn[data-toggle-proof="${ch.id}"]`);
              if (btn) {
                btn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
                const caret = btn.querySelector('.theory-ver-caret');
                if (caret) caret.textContent = shouldOpen ? '▾' : '▸';
                const mainRow = btn.closest('.theory-ver-main-row');
                if (mainRow) mainRow.classList.toggle('is-open', shouldOpen);
              }
            });
            syncToggleAllLabel();
          });
        }
        if (theoryDrawerEl) theoryDrawerEl.scrollTop = 0;
        contentEl.scrollTop = 0;
        return;
      }

      if (tabKey === 'sources') {
        const primary = (window.REACTOR_THEORY && window.REACTOR_THEORY.primarySources) || [];
        const platform = (window.REACTOR_THEORY && window.REACTOR_THEORY.platformSources) || [];

        const html = `
          <div class="theory-section-lead theory-section-lead--compact">
            <div class="theory-lead-text">
              <h2 class="theory-lead-title">Документальная и научная база</h2>
              <p class="theory-lead-desc">Библиографические записи оформлены по ГОСТ Р 7.0.5-2008. При расхождении параметров В-491 приоритет имеет учебник НИЯУ МИФИ [КН].</p>
            </div>
            <div class="theory-legend" aria-label="Условные обозначения статусов">
              <span class="theory-legend-label">Обозначения:</span>
              <span class="theory-status-chip is-confirmed">✔ подтверждено источником</span>
              <span class="theory-status-chip is-gap">⚠ неполные выходные данные / расхождение</span>
            </div>
          </div>

          <section class="theory-source-group" aria-labelledby="theorySourcesModelHead">
            <h3 class="theory-block-title" id="theorySourcesModelHead">1. Расчётная модель и паспорт ВВЭР-1200 (проект В-491)</h3>
            <div class="theory-sources-grid">
              ${renderSourceCards(primary, 'Применение в модели')}
            </div>
          </section>

          <section class="theory-source-group" aria-labelledby="theorySourcesPlatformHead">
            <h3 class="theory-block-title" id="theorySourcesPlatformHead">2. Источники обзорных разделов платформы</h3>
            <div class="theory-sources-grid">
              ${renderSourceCards(platform, 'Где использовано')}
            </div>
          </section>
        `;

        contentEl.innerHTML = html;
        if (theoryDrawerEl) theoryDrawerEl.scrollTop = 0;
        contentEl.scrollTop = 0;
        renderMathInTheory();
        return;
      }

      if (!window.REACTOR_THEORY || !window.REACTOR_THEORY.sections) return;
      const section = window.REACTOR_THEORY.sections[tabKey];
      if (!section) return;

      let html = `
        <div class="theory-section-lead">
          <div class="theory-lead-text">
            <h2 class="theory-lead-title">${escapeHtml(section.title)}</h2>
            <p class="theory-lead-desc">${escapeHtml(section.summary)}</p>
          </div>
          <div class="theory-legend" aria-label="Обозначение достоверности">
            <span class="theory-legend-label">Обозначения:</span>
            <span class="theory-status-chip is-confirmed">✔ базис / В-491</span>
            <span class="theory-status-chip is-mixed">✔+◇ источник + модель</span>
            <span class="theory-status-chip is-model">◇ оценка модели</span>
            <span class="theory-status-chip is-gap">⚠ нет в источниках</span>
          </div>
        </div>
      `;

      if (section.equations && section.equations.length > 0) {
        html += `<h3 class="theory-block-title">Математические уравнения модели</h3>`;
        html += `<div class="theory-eq-list">`;
        section.equations.forEach((eq, idx) => {
          html += `
            <article class="theory-card theory-eq-card">
              <div class="theory-eq-head">
                <div class="theory-card-header"><span class="theory-eq-index">${String(idx + 1).padStart(2, '0')}</span> ${escapeHtml(eq.name)}</div>
                ${renderStatusBadge(eq.status, eq.statusLabel)}
              </div>
              <div class="theory-formula-box">${escapeHtml(eq.formula)}</div>
              <div class="theory-explanation">${escapeHtml(eq.explanation)}</div>
            </article>
          `;
        });
        html += `</div>`;
      }

      if (section.parameters && section.parameters.length > 0) {
        const titleText = section.tableTitle || 'Ключевые физические параметры';
        html += `<h3 class="theory-block-title">${escapeHtml(titleText)}</h3>`;
        html += `
          <div class="theory-table-card">
            <table class="theory-params-table">
              <thead>
                <tr>
                  <th class="theory-col-sym">Обозначение</th>
                  <th class="theory-col-val">Значение в модели</th>
                  <th class="theory-col-desc">Физический смысл и источник</th>
                </tr>
              </thead>
              <tbody>
        `;
        section.parameters.forEach(p => {
          const statusHtml = p.status
            ? `<span class="theory-status-chip theory-status-chip--inline ${getStatusToneClass(p.status)}" title="Статус величины">${escapeHtml(p.status)}</span>`
            : '';
          html += `
            <tr>
              <td class="theory-param-sym">${escapeHtml(p.symbol)}</td>
              <td class="theory-param-val"><span class="theory-param-val-inner"><span class="theory-param-val-text">${escapeHtml(p.value)}</span>${statusHtml}</span></td>
              <td class="theory-param-desc">${escapeHtml(p.desc)}</td>
            </tr>
          `;
        });
        html += `
              </tbody>
            </table>
          </div>
        `;
      }

      if (section.description) {
        html += `
          <aside class="theory-limits-note" aria-label="Допущения и границы модели">
            <h3 class="theory-limits-title">Допущения и границы модели</h3>
            <p class="theory-limits-text">${escapeHtml(section.description)}</p>
          </aside>
        `;
      }

      contentEl.innerHTML = html;
      if (theoryDrawerEl) theoryDrawerEl.scrollTop = 0;
      contentEl.scrollTop = 0;
      renderMathInTheory();
    }

    function updateTheoryDrawerLiveTelemetry() {
      // Строгий академический справочник: телеметрия выводится в шапке и на БЩУ
    }

    function switchTheoryTab(tabKey, options = {}) {
      const normalized = THEORY_TAB_KEYS.includes(tabKey) ? tabKey : 'kinetics';
      currentTheoryTab = normalized;
      document.querySelectorAll('.theory-tab').forEach(btn => {
        const isActive = btn.getAttribute('data-theory-tab') === normalized;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      renderTheorySection(normalized);
      renderMathInTheory();
      const isDrawerOpen = Boolean(theoryDrawerEl && theoryDrawerEl.classList.contains('open'));
      if (isDrawerOpen && options.updateHash !== false) {
        updateUrlHash(`#theory/${normalized}`, { push: options.push !== false });
      }
      if (!options.silent) sound.click(580);
    }

    const theoryDrawerEl = document.getElementById('modalTheory') || document.getElementById('theoryDrawer');
    const theoryBackdropEl = document.getElementById('theoryBackdrop');
    const btnOpenTheoryEl = document.getElementById('btnTheory');
    const btnCloseTheoryEl = document.getElementById('btnCloseTheory');
    const btnBackTheoryEl = document.getElementById('btnBackTheory');
    const btnTheoryFeedbackEl = document.getElementById('btnTheoryFeedback');
    const btnTheoryStatusEl = document.getElementById('btnTheoryStatus');
    const theoryStatusPopoverEl = document.getElementById('theoryStatusPopover');
    let lastTheoryPopoverClosedAt = 0;
    let lastFeedbackDialogClosedAt = 0;
    let hasActivatedAnyView = false;

    // Первичное заполнение справочника ReactorLab
    renderTheorySection('kinetics');
    window.addEventListener('load', () => {
      renderMathInTheory();
    });

    // Обработчики кликов по вкладкам
    document.querySelectorAll('.theory-tab').forEach(btn => {
      btn.addEventListener('click', e => {
        const tabKey = e.currentTarget.getAttribute('data-theory-tab');
        if (tabKey) switchTheoryTab(tabKey);
      });
    });

    function isTheoryStatusPopoverOpen() {
      if (!theoryStatusPopoverEl) return false;
      if (theoryStatusPopoverEl.classList.contains('is-open-fallback')) return true;
      try {
        return Boolean(theoryStatusPopoverEl.matches && theoryStatusPopoverEl.matches(':popover-open'));
      } catch (_err) {
        return false;
      }
    }

    function positionTheoryStatusPopover() {
      if (!btnTheoryStatusEl || !theoryStatusPopoverEl) return;
      const tr = btnTheoryStatusEl.getBoundingClientRect();
      const pr = theoryStatusPopoverEl.getBoundingClientRect();
      const vw = window.innerWidth || document.documentElement.clientWidth || 1366;
      const vh = window.innerHeight || document.documentElement.clientHeight || 768;
      const popW = pr.width || Math.min(400, vw - 24);
      const popH = pr.height || 240;
      const left = Math.max(12, Math.min(tr.right - popW, vw - popW - 12));
      const top = Math.max(12, Math.min(tr.bottom + 8, vh - popH - 12));
      theoryStatusPopoverEl.style.left = `${Math.round(left)}px`;
      theoryStatusPopoverEl.style.top = `${Math.round(top)}px`;
    }

    function hideTheoryStatusPopover() {
      if (!theoryStatusPopoverEl) return;
      const wasOpen = isTheoryStatusPopoverOpen();
      theoryStatusPopoverEl.classList.remove('is-open-fallback');
      if (typeof theoryStatusPopoverEl.hidePopover === 'function') {
        try {
          if (theoryStatusPopoverEl.matches && theoryStatusPopoverEl.matches(':popover-open')) {
            theoryStatusPopoverEl.hidePopover();
          }
        } catch (_err) {}
      }
      if (btnTheoryStatusEl) btnTheoryStatusEl.setAttribute('aria-expanded', 'false');
      if (wasOpen) lastTheoryPopoverClosedAt = performance.now();
    }

    if (theoryStatusPopoverEl) {
      theoryStatusPopoverEl.addEventListener('toggle', event => {
        const isOpen = event.newState === 'open';
        if (btnTheoryStatusEl) btnTheoryStatusEl.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (isOpen) {
          positionTheoryStatusPopover();
          sound.click(620);
        } else {
          lastTheoryPopoverClosedAt = performance.now();
        }
      });

      theoryStatusPopoverEl.addEventListener('click', e => {
        const gotoBtn = e.target.closest('[data-theory-goto]');
        if (!gotoBtn) return;
        const targetTab = gotoBtn.dataset.theoryGoto;
        hideTheoryStatusPopover();
        if (targetTab) switchTheoryTab(targetTab);
      });

      if (btnTheoryStatusEl && typeof theoryStatusPopoverEl.showPopover !== 'function') {
        btnTheoryStatusEl.addEventListener('click', e => {
          e.stopPropagation();
          const nextOpen = !theoryStatusPopoverEl.classList.contains('is-open-fallback');
          theoryStatusPopoverEl.classList.toggle('is-open-fallback', nextOpen);
          btnTheoryStatusEl.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
          if (nextOpen) {
            positionTheoryStatusPopover();
            sound.click(620);
          } else {
            lastTheoryPopoverClosedAt = performance.now();
          }
        });
        document.addEventListener('click', e => {
          if (!theoryStatusPopoverEl.classList.contains('is-open-fallback')) return;
          if (theoryStatusPopoverEl.contains(e.target) || btnTheoryStatusEl.contains(e.target)) return;
          hideTheoryStatusPopover();
        });
      }

      window.addEventListener('resize', () => {
        if (isTheoryStatusPopoverOpen()) positionTheoryStatusPopover();
      }, { passive: true });
    }

    // Track closing of hubFeedbackDialog in capture phase so Escape inside feedback modal doesn't also dismiss #modalTheory
    document.addEventListener('close', e => {
      if (e.target && e.target.id === 'hubFeedbackDialog') {
        lastFeedbackDialogClosedAt = performance.now();
      }
    }, true);

    // Инженерный режим SCADA включен постоянно (ознакомительный режим удален)
    var isEngineeringMode = true;
    window.isEngineeringMode = true;
    if (typeof sim !== 'undefined') {
      sim.eduMode = false;
      sim.isEngineeringMode = true;
    }
    const simpleTooltipEl = document.getElementById('ttSimple');
    if (simpleTooltipEl) simpleTooltipEl.style.display = 'none';

    // --- URL HASH-РОУТИНГ (#systems, #controls, #core, #model3d, #reactor, #theory/*) ---
    // [ГЛАВНАЯ] (#hub) — обзорная стартовая вкладка (hub_view.js); открывается по умолчанию без хэша
    const VIEW_TO_HASH = {
      hub: '#hub',
      systems: '#systems',
      controls: '#controls',
      core: '#core',
      '3d': '#model3d',
      reactor: '#reactor'
    };

    const HASH_TO_VIEW = {
      '#hub': 'hub',
      '#systems': 'systems',
      '#controls': 'systems',
      '#core': 'core',
      '#model3d': '3d',
      '#3d': '3d',
      '#reactor': 'reactor'
    };

    let lastActiveViewHash = '#hub';

    function syncTheoryTopControls() {
      if (btnBackTheoryEl) {
        const backLower = (lastActiveViewHash || '#hub').trim().toLowerCase();
        if (backLower.startsWith('#hub/')) {
          btnBackTheoryEl.textContent = '← Назад к разделу';
        } else if (backLower === '#hub' || !backLower) {
          btnBackTheoryEl.textContent = '← На главную';
        } else if (backLower === '#reactor') {
          btnBackTheoryEl.textContent = '← К паспорту В-491';
        } else {
          btnBackTheoryEl.textContent = '← В симулятор';
        }
      }
      if (btnTheoryFeedbackEl) {
        const mode = sim.viewMode || 'hub';
        btnTheoryFeedbackEl.hidden = (mode === 'hub' || mode === 'reactor');
      }
    }

    function updateUrlHash(targetHash, options = {}) {
      if (window.location.hash !== targetHash) {
        if (options.push && window.history && window.history.pushState) {
          window.history.pushState(null, '', targetHash);
        } else if (window.history && window.history.replaceState) {
          window.history.replaceState(null, '', targetHash);
        } else {
          window.location.hash = targetHash;
        }
      }
      if (typeof window.syncHubTopNav === 'function') window.syncHubTopNav();
    }

    function openTheoryDrawer(updateHash = true, tabKey = undefined) {
      const modalTheory = document.getElementById('modalTheory') || theoryDrawerEl;
      if (updateHash) {
        const curHash = (window.location.hash || '').trim();
        if (curHash && !isTheoryHash(curHash)) {
          lastActiveViewHash = curHash;
        } else if (!curHash) {
          lastActiveViewHash = VIEW_TO_HASH[sim.viewMode] || '#hub';
        }
      }
      if (modalTheory) {
        modalTheory.classList.add('open');
        modalTheory.scrollTop = 0;
      }
      if (theoryBackdropEl) theoryBackdropEl.classList.add('open');
      if (btnOpenTheoryEl) {
        btnOpenTheoryEl.classList.add('active');
        btnOpenTheoryEl.setAttribute('aria-expanded', 'true');
      }
      if (tabKey && THEORY_TAB_KEYS.includes(tabKey)) {
        switchTheoryTab(tabKey, { updateHash: false, silent: true });
      } else {
        renderMathInTheory();
      }
      syncTheoryTopControls();
      if (updateHash) {
        const nextHash = `#theory/${currentTheoryTab || 'kinetics'}`;
        updateUrlHash(nextHash, { push: true });
      }
      sound.click(610);
    }

    function closeTheoryDrawer(restoreHash = true) {
      hideTheoryStatusPopover();
      const modalTheory = document.getElementById('modalTheory') || theoryDrawerEl;
      if (modalTheory) modalTheory.classList.remove('open');
      if (theoryBackdropEl) theoryBackdropEl.classList.remove('open');
      if (btnOpenTheoryEl) {
        btnOpenTheoryEl.classList.remove('active');
        btnOpenTheoryEl.setAttribute('aria-expanded', 'false');
      }
      if (restoreHash && isTheoryHash(window.location.hash)) {
        updateUrlHash(lastActiveViewHash || '#hub', { push: false });
      }
      sound.click(610);
    }

    if (btnOpenTheoryEl) {
      btnOpenTheoryEl.addEventListener('click', () => {
        if (theoryDrawerEl && theoryDrawerEl.classList.contains('open')) {
          closeTheoryDrawer(true);
        } else {
          openTheoryDrawer(true);
        }
      });
    }

    if (btnCloseTheoryEl) {
      btnCloseTheoryEl.addEventListener('click', () => closeTheoryDrawer(true));
    }

    if (btnBackTheoryEl) {
      btnBackTheoryEl.addEventListener('click', () => closeTheoryDrawer(true));
    }

    if (theoryBackdropEl) {
      theoryBackdropEl.addEventListener('click', () => closeTheoryDrawer(true));
    }

    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (isTheoryStatusPopoverOpen()) {
        if (theoryStatusPopoverEl && theoryStatusPopoverEl.classList.contains('is-open-fallback')) {
          hideTheoryStatusPopover();
        }
        return;
      }
      if (performance.now() - lastTheoryPopoverClosedAt < 100) return;
      const fbDialog = document.getElementById('hubFeedbackDialog');
      if ((fbDialog && fbDialog.open) || (performance.now() - lastFeedbackDialogClosedAt < 100)) return;
      if (theoryDrawerEl && theoryDrawerEl.classList.contains('open')) {
        closeTheoryDrawer(true);
      }
    });

    // Подрежимы единого экрана [БЩУ]: единый Обзор (overview) и полноэкранные зоны (cross | turbine | cooling)
    const SYSTEMS_SUBMODES = ['overview', 'cross', 'turbine', 'cooling'];
    let hasInitSystemsSubMode = false;

    function setSystemsSubMode(subMode, opts = {}) {
      const next = SYSTEMS_SUBMODES.includes(subMode) ? subMode : 'overview';
      sim.systemsSubMode = next;
      hasInitSystemsSubMode = true;
      cam.x = 0;
      cam.y = 0;
      cam.zoom = 1.0;
      updateZoomReadout();
      const ribbon = document.getElementById('stagesRibbon');
      if (ribbon) ribbon.style.display = 'none';
      if (window.SvbuHMI && typeof window.SvbuHMI.onSubModeChange === 'function') {
        window.SvbuHMI.onSubModeChange(next);
      }
      if (!opts.silent) sound.click(610);
    }
    window.setSystemsSubMode = setSystemsSubMode;

    function syncTopbarActualHeight() {
      const topbarEl = document.querySelector('.topbar');
      if (!topbarEl) return;
      const h = topbarEl.offsetHeight;
      if (h > 0) {
        document.documentElement.style.setProperty('--topbar-actual-h', h + 'px');
      }
    }
    window.syncTopbarActualHeight = syncTopbarActualHeight;

    const topbarNodeForResize = document.querySelector('.topbar');
    if (topbarNodeForResize && typeof ResizeObserver === 'function') {
      const topbarRo = new ResizeObserver(() => syncTopbarActualHeight());
      topbarRo.observe(topbarNodeForResize);
    }

    function setSimControlsMobileOpen(open) {
      const panel = document.getElementById('simTopControls') || document.querySelector('.top-controls.header-right');
      const toggleBtn = document.getElementById('btnSimControlsToggle');
      if (!panel || !toggleBtn) return;
      syncTopbarActualHeight();
      panel.classList.toggle('is-mobile-open', Boolean(open));
      toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    // Активация одного из 4 полноэкранных режимов ([БЩУ], [АКТИВНАЯ ЗОНА], [3D МОДЕЛЬ], [О РЕАКТОРЕ])
    function activateViewMode(mode, options = {}) {
      const mappedMode = (mode === 'controls') ? 'systems' : mode;
      const normalizedMode = VIEW_TO_HASH[mappedMode] ? mappedMode : 'systems';
      const prevMode = sim.viewMode;
      const shouldUpdateHash = options.updateHash !== false;

      if (typeof document !== 'undefined' && document.body) {
        document.body.dataset.view = normalizedMode;
      }
      setSimControlsMobileOpen(false);
      if (typeof window.closeMobileNavDrawer === 'function') {
        window.closeMobileNavDrawer(false);
      }

      document.querySelectorAll('.view-tab').forEach(b => {
        const active = b.dataset.view === normalizedMode;
        b.classList.toggle('active', active);
        if (active && typeof b.scrollIntoView === 'function') {
          try {
            b.scrollIntoView({ inline: 'nearest', block: 'nearest' });
          } catch (_err) {}
        }
      });

      sim.viewMode = normalizedMode;
      hasActivatedAnyView = true;

      if (shouldUpdateHash) {
        const nextHash = (typeof options.hash === 'string' && options.hash)
          ? options.hash
          : (VIEW_TO_HASH[normalizedMode] || '#systems');
        lastActiveViewHash = nextHash;
        if (theoryDrawerEl && theoryDrawerEl.classList.contains('open')) {
          hideTheoryStatusPopover();
          theoryDrawerEl.classList.remove('open');
          if (theoryBackdropEl) theoryBackdropEl.classList.remove('open');
        }
        if (btnOpenTheoryEl) {
          btnOpenTheoryEl.classList.remove('active');
          btnOpenTheoryEl.setAttribute('aria-expanded', 'false');
        }
        updateUrlHash(nextHash, { push: options.push !== false });
      } else {
        const curHash = (window.location.hash || '').trim();
        if (curHash && !isTheoryHash(curHash)) {
          if (normalizedMode !== 'hub' || curHash.toLowerCase().startsWith('#hub')) {
            lastActiveViewHash = curHash;
          } else {
            lastActiveViewHash = VIEW_TO_HASH[normalizedMode] || '#systems';
          }
        }
      }

      if (normalizedMode === 'hub' && options.resetSubpage) {
        if (typeof window.setHubSubpage === 'function') window.setHubSubpage(null, { updateHash: false });
        else if (typeof window.resetHubView === 'function') window.resetHubView();
      }

      cam.x = 0;
      cam.y = 0;
      cam.zoom = 1.0;
      canvasContainer.style.cursor = (normalizedMode === 'core') ? 'default' : 'grab';

      const viewportScreen = document.getElementById('viewportScreen');
      const controlsScreen = document.getElementById('controlsScreen');
      const reactorScreen = document.getElementById('reactorScreen');
      const isControls = normalizedMode === 'controls';
      const is3D = normalizedMode === '3d';
      const isSystems = normalizedMode === 'systems';
      const isCore = normalizedMode === 'core';
      const isHub = normalizedMode === 'hub';
      const isReactor = normalizedMode === 'reactor';

      try {
        document.querySelectorAll('.hub-top-dropdown').forEach(p => {
          if (typeof p.hidePopover === 'function' && p.matches && p.matches(':popover-open')) {
            p.hidePopover();
          }
        });
      } catch (_err) {}

      const hubScreen = document.getElementById('tab-hub');
      if (hubScreen) hubScreen.classList.toggle('active', isHub);
      const hubTopNav = document.getElementById('hubTopNav');
      if (hubTopNav) hubTopNav.style.display = isHub ? 'flex' : 'none';
      const hubTopRight = document.getElementById('hubTopRight');
      if (hubTopRight) hubTopRight.style.display = (isHub || isReactor) ? 'flex' : 'none';
      const modeTabsNav = document.getElementById('modeTabsNav') || document.querySelector('.mode-tabs');
      if (modeTabsNav) modeTabsNav.style.display = isHub ? 'none' : 'flex';
      const v491NavGroup = document.getElementById('v491-nav-group');
      if (v491NavGroup) v491NavGroup.style.display = isHub ? 'none' : 'flex';
      const headerRight = document.querySelector('.top-controls.header-right');
      if (headerRight) headerRight.style.display = (isHub || isReactor) ? 'none' : 'flex';
      const btnTheoryEl = document.getElementById('btnTheory');
      if (btnTheoryEl) btnTheoryEl.style.display = isHub ? 'none' : 'inline-flex';
      // Полоса баланса реактивности живёт в нижней панели единого [БЩУ]
      const reactivityBarEl = document.getElementById('globalTelemetryBar');
      if (reactivityBarEl) reactivityBarEl.style.display = isSystems ? 'flex' : 'none';
      const svbuShellEl = document.getElementById('svbuShell');
      if (svbuShellEl) svbuShellEl.hidden = !isSystems;
      if (controlsScreen) controlsScreen.classList.toggle('active', false);
      if (reactorScreen) {
        reactorScreen.classList.toggle('active', isReactor);
        if (isReactor) reactorScreen.scrollTop = 0;
      }
      viewportScreen.style.display = (isHub || isReactor) ? 'none' : 'flex';
      tooltipEl.style.display = 'none';
      const briefElOnSwitch = document.getElementById('scenarioBrief');
      if (briefElOnSwitch && (isHub || isReactor || (window.innerWidth <= 960 && prevMode !== normalizedMode))) {
        briefElOnSwitch.hidden = true;
      }
      if (typeof window.syncHubTopNav === 'function') window.syncHubTopNav();
      syncTopbarActualHeight();
      if (isHub || isReactor) {
        syncCoreMobileMode();
        return;
      }

      const subSwitchEl = document.getElementById('systemsSubSwitch');
      if (subSwitchEl) subSwitchEl.style.display = 'none';
      if (isSystems) {
        if (options.subMode && SYSTEMS_SUBMODES.includes(options.subMode)) {
          sim.systemsSubMode = options.subMode;
          hasInitSystemsSubMode = true;
        } else if (mode === 'controls') {
          sim.systemsSubMode = 'overview';
          hasInitSystemsSubMode = true;
          if (window.SvbuHMI && typeof window.SvbuHMI.showQuickPost === 'function') {
            window.SvbuHMI.showQuickPost();
          }
        } else if (!hasInitSystemsSubMode || !SYSTEMS_SUBMODES.includes(sim.systemsSubMode)) {
          sim.systemsSubMode = 'overview';
          hasInitSystemsSubMode = true;
        }
      }
      const ribbon = document.getElementById('stagesRibbon');
      if (ribbon) ribbon.style.display = 'none';
      const coreModeBarEl = document.getElementById('coreModeBar');
      if (coreModeBarEl) coreModeBarEl.hidden = !isCore;
      if (isCore && !sim.coreSubMode) sim.coreSubMode = '2d';
      const core3dOn = isCore && sim.coreSubMode !== '2d';
      document.getElementById('canvasOverlayTop').style.display = (is3D || isSystems || core3dOn) ? 'none' : 'flex';
      const viewCtrlEl = document.getElementById('canvasViewControls');
      if (viewCtrlEl) viewCtrlEl.style.display = '';
      syncCoreMobileMode();

      const core3dControlsEl = document.getElementById('core3DControls');
      if (core3dControlsEl) core3dControlsEl.style.display = core3dOn ? 'flex' : 'none';
      const coreInfoPanelEl = document.getElementById('coreInfoPanel');
      if (coreInfoPanelEl) coreInfoPanelEl.style.display = (isCore && !core3dOn) ? '' : 'none';

      document.getElementById('threeContainer').style.display = (is3D || core3dOn) ? 'block' : 'none';
      document.getElementById('threeToolbar').style.display = is3D ? 'flex' : 'none';
      document.getElementById('threeHelpBadge').style.display = (is3D || core3dOn) ? 'block' : 'none';
      document.getElementById('simCanvas').style.display = (is3D || isSystems || core3dOn) ? 'none' : 'block';
      tooltipEl.style.display = 'none';

      if (is3D) {
        threeCtrl.ensureInitialized();
        if (['core', 'tvs', 'fuelrod'].includes(threeCtrl.state.viewKind)) {
          threeCtrl.showReactor();
        }
        threeCtrl.resize();
        threeCtrl.updateHudZoom();
      } else if (isSystems) {
        document.getElementById('webglErrorBanner').style.display = 'none';
        lastChartSampleTime = 0;
        sampleCharts(performance.now(), true);
        if (window.SvbuHMI && typeof window.SvbuHMI.onActivate === 'function') {
          window.SvbuHMI.onActivate(sim.systemsSubMode);
        }
      } else if (core3dOn) {
        setCoreSubMode(sim.coreSubMode);
      } else {
        document.getElementById('webglErrorBanner').style.display = 'none';
        if (isCore && typeof window.syncCoreMobileBar === 'function') {
          window.syncCoreMobileBar();
        }
        resizeSimCanvas();
        updateZoomReadout();
        renderCanvas(0.016);
      }
    }

    function setCoreSubMode(subMode) {
      const allowed = ['2d', 'core', 'tvs', 'fuelrod'];
      const next = allowed.includes(subMode) ? subMode : '2d';
      sim.coreSubMode = next;
      const isCore3d = next !== '2d';

      document.querySelectorAll('.core-mode-tab').forEach(btn => {
        const active = btn.dataset.coreSub === next;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      if (sim.viewMode !== 'core') return;

      const core3dControlsEl = document.getElementById('core3DControls');
      if (core3dControlsEl) core3dControlsEl.style.display = isCore3d ? 'flex' : 'none';
      const coreInfoPanelEl = document.getElementById('coreInfoPanel');
      if (coreInfoPanelEl) coreInfoPanelEl.style.display = isCore3d ? 'none' : '';
      document.getElementById('threeContainer').style.display = isCore3d ? 'block' : 'none';
      document.getElementById('threeToolbar').style.display = 'none';
      document.getElementById('threeHelpBadge').style.display = isCore3d ? 'block' : 'none';
      document.getElementById('simCanvas').style.display = isCore3d ? 'none' : 'block';
      document.getElementById('canvasOverlayTop').style.display = isCore3d ? 'none' : (isCoreCompactCameraActive() ? 'flex' : 'none');
      tooltipEl.style.display = 'none';
      syncCoreMobileMode();

      if (isCore3d) {
        threeCtrl.ensureInitialized();
        if (next === 'core') threeCtrl.showCore();
        else if (next === 'tvs') threeCtrl.showTvs();
        else if (next === 'fuelrod') threeCtrl.showFuelRod();
        threeCtrl.resize();
        threeCtrl.updateHudZoom();
      } else {
        document.getElementById('webglErrorBanner').style.display = 'none';
        if (typeof window.syncCoreMobileBar === 'function') window.syncCoreMobileBar();
        resizeSimCanvas();
        updateZoomReadout();
        renderCanvas(0.016);
      }
    }
    window.setCoreSubMode = setCoreSubMode;

    function applyHashRoute() {
      const rawHash = (window.location.hash || '').trim();
      const lowerHash = rawHash.toLowerCase();
      if (isTheoryHash(lowerHash)) {
        const tabSlug = parseTheoryTabFromHash(lowerHash);
        if (!tabSlug || THEORY_TAB_KEYS.includes(tabSlug)) {
          const baseView = hasActivatedAnyView ? (sim.viewMode || 'hub') : 'hub';
          if (!hasActivatedAnyView) lastActiveViewHash = '#hub';
          activateViewMode(baseView, { updateHash: false });
          openTheoryDrawer(false, tabSlug || undefined);
          return;
        }
      }

      if (theoryDrawerEl && theoryDrawerEl.classList.contains('open')) {
        closeTheoryDrawer(false);
      }

      if (lowerHash === '' || lowerHash === '#' || lowerHash === '#hub' || lowerHash === '#hub/') {
        activateViewMode('hub', { updateHash: false });
        if (typeof window.setHubSubpage === 'function') window.setHubSubpage(null, { updateHash: false });
        else if (typeof window.resetHubView === 'function') window.resetHubView();
        lastActiveViewHash = '#hub';
        if (lowerHash !== '#hub') {
          updateUrlHash('#hub', { push: false });
        }
        return;
      }

      if (lowerHash.startsWith('#hub/')) {
        const slug = lowerHash.slice(5).replace(/\/+$/, '');
        activateViewMode('hub', { updateHash: false });
        if (typeof window.hasHubSubpage === 'function' && window.hasHubSubpage(slug)) {
          window.setHubSubpage(slug, { updateHash: false });
        } else if (typeof window.showHubNotFound === 'function') {
          window.showHubNotFound(rawHash);
        }
        return;
      }

      if (Object.prototype.hasOwnProperty.call(HASH_TO_VIEW, lowerHash)) {
        const targetMode = HASH_TO_VIEW[lowerHash];
        const canonicalHash = VIEW_TO_HASH[targetMode] || '#systems';
        activateViewMode(targetMode, { updateHash: false });
        if (lowerHash !== canonicalHash && lowerHash !== '#3d') {
          updateUrlHash(canonicalHash, { push: false });
        }
        return;
      }

      // Неизвестный хэш: показываем экран 404 внутри [ГЛАВНАЯ], не затирая адресную строку
      activateViewMode('hub', { updateHash: false });
      if (typeof window.showHubNotFound === 'function') {
        window.showHubNotFound(rawHash);
      }
      if (typeof window.syncHubTopNav === 'function') window.syncHubTopNav();
    }

    // Главные переключатели 4 полноэкранных режимов ([БЩУ], [АКТИВНАЯ ЗОНА], [3D МОДЕЛЬ], [О РЕАКТОРЕ])
    document.querySelectorAll('.view-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        activateViewMode(btn.dataset.view, { updateHash: true, push: true });
        sound.click(620);
      });
    });

    // Плашка 2D/3D подрежимов внутри вкладки [АКТИВНАЯ ЗОНА]
    document.querySelectorAll('.core-mode-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        setCoreSubMode(btn.dataset.coreSub);
        sound.click(580);
      });
    });

    // Клик по логотипу ReactorLab возвращает на стартовую страницу платформы (#hub)
    const brandHomeEl = document.getElementById('brandHome') || document.querySelector('.brand-block');
    if (brandHomeEl) {
      brandHomeEl.addEventListener('click', () => {
        activateViewMode('hub', { updateHash: true, push: true, resetSubpage: true });
        sound.click(620);
      });
      brandHomeEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activateViewMode('hub', { updateHash: true, push: true, resetSubpage: true });
          sound.click(620);
        }
      });
    }

    // Кнопка оперативного восстановления номинала 100% при сработавшем АЗ-1
    const btnResetNominal = document.getElementById('btnResetNominal');
    if (btnResetNominal) {
      btnResetNominal.addEventListener('click', () => {
        if (typeof resetPhysicsToNominal === 'function') {
          resetPhysicsToNominal(sim);
        }
        sim.az1Tripped = false;
        sim.az1Reason = '';
        sim.az1CauseCleared = false;
        sim.az1SafetyChecked = false;
        sim.group10Pos = 72.4;
        sim.groups1to9Pos = 100.0;
        sim.thermalPowerMW = 3200.0;
        sim.nominalPowerMW = 3200.0;
        sim.targetThermalPowerMW = 3200.0;
        sim.armTargetMW = 3200.0;
        sim.armEnabled = true;
        sim.withdrawing1to9 = false;
        sim.rodCommand = 0;
        sim.rodStepTargetPct = null;
        sim.rodStepCooldownS = 0;
        sim.primaryPressureMPa = 16.20;
        sim.coreInletTempC = 298.6;
        sim.coreOutletTempC = 329.7;
        sim.decayHeatMW = 215.0;
        sim.electricalPowerMW = 1200.0;
        sim.boronConc = 6.20;
        sim.subcoolingMarginC = 18.66;
        sim.steamHeaderPressMPa = 7.00;
        sim.turbineRpm = 3000;
        sim.gridFreqHz = 50.0;
        sim.generatorConnected = true;
        if (Array.isArray(sim.loops)) {
          sim.loops.forEach(l => {
            l.pumpOn = true;
            l.rpm = 1000;
            l.flowPct = 100;
            l.tHot = 329.7;
            l.tCold = 298.6;
            l.sgLevelM = 2.70;
            l.sgPressMPa = 7.00;
          });
        }
        if (typeof syncPrimaryMassAndBoron === 'function') syncPrimaryMassAndBoron(sim);
        addLog('ОПЕРАТИВНОЕ ВОССТАНОВЛЕНИЕ: Сброс АЗ-1, возврат реактора в стационарный номинал 100% (3200 МВт, Гр.12 = 72.4%, Гр.1-11 = 100%).', 'ok');
        sound.click(650);
        renderCanvas(0.016);
      });
    }

    window.addEventListener('hashchange', applyHashRoute);
    window.addEventListener('popstate', applyHashRoute);
    window.addEventListener('DOMContentLoaded', applyHashRoute);
    applyHashRoute();

    function populateTooltipDOM(info, mx, my, rect) {
      tooltipEl.style.display = 'block';
      document.getElementById('ttTitle').textContent = info.title;
      document.getElementById('ttSub').textContent = info.sub;
      document.getElementById('ttDesc').textContent = info.desc;
      const simpleEl = document.getElementById('ttSimple');
      if (sim.eduMode) {
        simpleEl.style.display = 'block';
        const plain = resolvePlainText(info.title, info.simple);
        simpleEl.innerHTML = `<b>Простыми словами:</b> ${plain}`;
      } else {
        simpleEl.style.display = 'none';
      }
      document.getElementById('ttTelemetry').textContent = info.telemetry();

      let tx = mx + 16;
      let ty = my + 16;
      if (tx + 355 > rect.width) tx = Math.max(8, mx - 360);
      if (ty + 185 > rect.height) ty = Math.max(8, my - 185);
      tooltipEl.style.left = tx + 'px';
      tooltipEl.style.top = ty + 'px';
    }

    function checkHotspotHover(rect) {
      if (sim.viewMode !== 'core') return;
      let found = null;
      for (let i = activeHotspots.length - 1; i >= 0; i--) {
        const h = activeHotspots[i];
        if (h.r) {
          const dx = cam.worldX - h.x;
          const dy = cam.worldY - h.y;
          if (dx * dx + dy * dy <= h.r * h.r) {
            found = h;
            break;
          }
        } else if (
          cam.worldX >= h.x &&
          cam.worldX <= h.x + h.w &&
          cam.worldY >= h.y &&
          cam.worldY <= h.y + h.h
        ) {
          found = h;
          break;
        }
      }

      sim.hoveredHotspot = found;
      canvasContainer.style.cursor = found && (found.onClick || found.assemblyId) ? 'pointer' : (sim.viewMode === 'core' ? 'default' : (cam.dragging ? 'grabbing' : 'grab'));

      const isTouchOnly = window.matchMedia && window.matchMedia('(hover: none)').matches;
      if (found && sim.viewMode !== 'core' && !isTouchOnly) {
        populateTooltipDOM(found, cam.mouseX, cam.mouseY, rect);
      } else {
        tooltipEl.style.display = 'none';
      }
    }

    // 2D мнемосхемы систем (панорама, разрез, 4 петли, вспомогательные функции) вынесены в views_2d.js

        // Модуль картограммы активной зоны и паспорта ТВС вынесен в core_cartogram.js

        // 3D WebGL / Three.js модуль (threeCtrl, VVEROrbitControls, VVER_SPECS) вынесен в view_3d.js

    // ГЛАВНАЯ ФУНКЦИЯ РЕНДЕРИНГА ХОЛСТА
    function renderCanvas(dtReal = 0.016) {
      if (sim.viewMode === '3d' || isCore3DActive()) {
        threeCtrl.updateAndRender(dtReal);
        return;
      }
      if (sim.viewMode === 'systems' || sim.viewMode === 'controls' || sim.viewMode === 'hub' || sim.viewMode === 'reactor') {
        return;
      }
      const compactCore = isCoreCompactCameraActive();
      if (compactCore) {
        simCanvas.style.width = '';
        simCanvas.style.height = '';
      }
      const { rect } = getSimStageRect();
      if (rect.width < 2 || rect.height < 2) return;
      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (simCanvas.width !== targetW || simCanvas.height !== targetH) {
        simCanvas.width = targetW;
        simCanvas.height = targetH;
      }
      if (!compactCore) {
        simCanvas.style.width = rect.width + 'px';
        simCanvas.style.height = rect.height + 'px';
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
      const isCore = (sim.viewMode === 'core');
      // Картограмма вписывается с сохранением пропорций: поля по бокам заливаются тем же градиентом,
      // что и подложка картограммы, без сетки, — фон выглядит сплошным на любом экране
      if (isCore && typeof window.fillLightSkyBackdrop === 'function') {
        window.fillLightSkyBackdrop(ctx, rect.width, rect.height);
      } else {
        ctx.fillStyle = isCore ? '#DFE8EF' : '#FFFFFF';
        ctx.fillRect(0, 0, rect.width, rect.height);
      }

      // Строгая инженерная координатная сетка (Slate Light SCADA #64748B)
      ctx.save();
      ctx.strokeStyle = isCore ? 'rgba(0, 0, 0, 0)' : 'rgba(100, 116, 139, 0.14)';
      ctx.lineWidth = 1;
      const useCam = !isCore || isCoreCompactCameraActive();
      const curZoom = useCam ? cam.zoom : 1.0;
      const curPanX = useCam ? cam.x : 0;
      const curPanY = useCam ? cam.y : 0;

      const gridStep = 36 * curZoom;
      const ox = ((curPanX % gridStep) + gridStep) % gridStep;
      const oy = ((curPanY % gridStep) + gridStep) % gridStep;
      ctx.beginPath();
      for (let x = ox; x < rect.width; x += gridStep) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, rect.height);
      }
      for (let y = oy; y < rect.height; y += gridStep) {
        ctx.moveTo(0, y);
        ctx.lineTo(rect.width, y);
      }
      ctx.stroke();
      ctx.restore();

      const sz = getBaseSceneSize();
      const scaleFit = Math.min(rect.width / sz.w, rect.height / sz.h) * curZoom;
      const offsetX = (rect.width - sz.w * scaleFit) / 2 + curPanX;
      const offsetY = (rect.height - sz.h * scaleFit) / 2 + curPanY;

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scaleFit, scaleFit);

      if (sim.viewMode === 'systems') {
        if (sim.systemsSubMode === 'panorama') {
          renderPanoramicSystemsView();
        } else {
          renderCrossSectionView();
        }
      } else if (sim.viewMode === 'core') {
        renderCoreCartogramView();
      }

      ctx.restore();
    }

    // --- 8. ОБНОВЛЕНИЕ ТЕЛЕМЕТРИИ DOM И ИНТЕРФЕЙСА БЩУ ---
    function updateDOMTelemetry() {
      const pctNom = (sim.thermalPowerMW / 3200.0) * 100.0;
      const freqHz = sim.acPower === false ? 0.0 : (typeof sim.gridFreqHz === 'number' ? sim.gridFreqHz : 50.0);

      const kpiThermal = document.getElementById('kpiThermal');
      if (kpiThermal) kpiThermal.textContent = `${sim.thermalPowerMW.toFixed(1)} МВт (${pctNom.toFixed(1)}%)`;
      const kpiElec = document.getElementById('kpiElec');
      if (kpiElec) kpiElec.textContent = `${sim.electricalPowerMW.toFixed(1)} МВт`;
      const kpiP1 = document.getElementById('kpiP1');
      if (kpiP1) kpiP1.textContent = `${sim.primaryPressureMPa.toFixed(2)} МПа`;
      const kpiSubcool = document.getElementById('kpiSubcool');
      if (kpiSubcool) kpiSubcool.textContent = `${sim.subcoolingMarginC.toFixed(1)} °C`;
      const kpiBoron = document.getElementById('kpiBoron');
      if (kpiBoron) kpiBoron.textContent = `${sim.boronConc.toFixed(2)} г/кг`;
      const rhoSign = sim.rhoTotal >= 0 ? '+' : '';
      const kpiReactivity = document.getElementById('kpiReactivity');
      if (kpiReactivity) kpiReactivity.textContent = `${rhoSign}${sim.rhoTotal.toFixed(1)} pcm`;
      const kpiFreq = document.getElementById('kpiFreq');
      if (kpiFreq) kpiFreq.textContent = `${freqHz.toFixed(2)} Гц`;
      const kpiP2 = document.getElementById('kpiP2');
      if (kpiP2) kpiP2.textContent = `${sim.steamHeaderPressMPa.toFixed(2)} МПа`;

      // Бейдж режима работы реактора в шапке SCADA
      const badge = document.getElementById('modeBadge');
      if (badge) {
        badge.className = 'mode-badge';
        if (sim.az1Tripped) {
          badge.textContent = 'АВАРИЙНАЯ ЗАЩИТА АЗ-1 (ОСТАНОВ)';
          badge.classList.add('danger');
        } else if (sim.saozActive) {
          badge.textContent = 'РАБОТА САОЗ (ПОДАЧА ИЗ ГЕ-1)';
          badge.classList.add('danger');
        } else if (sim.spotActive && !sim.loops[0].pumpOn) {
          badge.textContent = 'ОБЕСТОЧИВАНИЕ • РЕЖИМ СПОТ (ЕЦ)';
          badge.classList.add('warn');
        } else if (sim.neutronFlux < 1e-3) {
          // МКУ — по нейтронной мощности (≈ 10⁻⁴…10⁻³ Nном); тепловая мощность включает остаточное тепло
          badge.textContent = 'МКУ (МИНИМАЛЬНО КОНТРОЛИРУЕМЫЙ УРОВЕНЬ)';
          badge.classList.add('warn');
        } else if (pctNom < 92.0) {
          badge.textContent = `ЭНЕРГЕТИЧЕСКИЙ РЕЖИМ (${pctNom.toFixed(0)}% Nном)`;
        } else {
          badge.textContent = 'НОМИНАЛЬНЫЙ РЕЖИМ (100% Nном)';
        }
      }

      const btnReset = document.getElementById('btnResetNominal');
      if (btnReset) {
        btnReset.style.display = sim.az1Tripped ? 'inline-flex' : 'none';
      }

      const simToggle = document.getElementById('btnSimControlsToggle');
      const simBadge = document.getElementById('simControlsBadge');
      if (simToggle && simBadge) {
        const spdText = sim.timeSpeed === 0 ? 'Пауза' : `${sim.timeSpeed}x`;
        const nextBadge = sim.az1Tripped ? `АЗ-1 · ${spdText}` : spdText;
        if (simBadge.textContent !== nextBadge) simBadge.textContent = nextBadge;
        simToggle.classList.toggle('is-alarm', Boolean(sim.az1Tripped || sim.primaryLeakActive));
        simToggle.classList.toggle('is-warn', !sim.az1Tripped && !sim.primaryLeakActive && Boolean(sim.saozActive || sim.spotActive));
      }

      // Нижний HUD баланса реактивности (на холсте СИСТЕМЫ)
      const fmtSigned = v => (v >= 0 ? '+' : '') + Math.round(v);
      const hudRhoRods = document.getElementById('hudRhoRods');
      if (hudRhoRods) hudRhoRods.textContent = fmtSigned(sim.rhoRods);
      const hudRhoBoron = document.getElementById('hudRhoBoron');
      if (hudRhoBoron) hudRhoBoron.textContent = fmtSigned(sim.rhoBoron);
      const hudRhoDoppler = document.getElementById('hudRhoDoppler');
      if (hudRhoDoppler) hudRhoDoppler.textContent = fmtSigned(sim.rhoDoppler);
      const hudRhoMod = document.getElementById('hudRhoMod');
      if (hudRhoMod) hudRhoMod.textContent = fmtSigned(sim.rhoModerator);
      const hudRhoXe = document.getElementById('hudRhoXe');
      if (hudRhoXe) hudRhoXe.textContent = fmtSigned(sim.rhoXenon);
      const hudTfuel = document.getElementById('hudTfuel');
      if (hudTfuel) hudTfuel.textContent = `${Math.round(sim.fuelTempC)} °C`;
      const hudKqMax = document.getElementById('hudKqMax');
      if (hudKqMax) hudKqMax.textContent = sim.kqMax.toFixed(2);
      const hudBurnup = document.getElementById('hudBurnup');
      if (hudBurnup) hudBurnup.textContent = `${(typeof sim.avgBurnupGWdT === 'number' ? sim.avgBurnupGWdT : 24.42).toFixed(2)} ГВт·сут/т`;
      const hudCampaignDays = document.getElementById('hudCampaignDays');
      if (hudCampaignDays) hudCampaignDays.textContent = `${(typeof sim.operationalDays === 'number' ? sim.operationalDays : 0.0).toFixed(1)} сут`;

      // Обновление живой телеметрии в открытой шторке теории
      updateTheoryDrawerLiveTelemetry();
    }

    // --- 9. УПРАВЛЕНИЕ СКОРОСТЬЮ МОДЕЛИРОВАНИЯ И ТАЙМСКИП ---
    const btnSimControlsToggle = document.getElementById('btnSimControlsToggle');
    const simTopControlsEl = document.getElementById('simTopControls') || document.querySelector('.top-controls.header-right');
    if (btnSimControlsToggle && simTopControlsEl) {
      btnSimControlsToggle.addEventListener('click', e => {
        e.stopPropagation();
        const isOpen = simTopControlsEl.classList.contains('is-mobile-open');
        setSimControlsMobileOpen(!isOpen);
        sound.click(610);
      });
      document.addEventListener('click', e => {
        if (!simTopControlsEl.classList.contains('is-mobile-open')) return;
        if (simTopControlsEl.contains(e.target) || btnSimControlsToggle.contains(e.target)) return;
        setSimControlsMobileOpen(false);
      });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && simTopControlsEl.classList.contains('is-mobile-open')) {
          setSimControlsMobileOpen(false);
        }
      });
    }

    document.querySelectorAll('[data-speed]').forEach(btn => {
      btn.addEventListener('click', () => {
        const spd = parseInt(btn.dataset.speed, 10);
        sim.timeSpeed = spd;
        sim.timeScale = spd;
        document.querySelectorAll('[data-speed]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        updateDOMTelemetry();
        sound.click(600);
      });
    });

    const timeskipDropdown = document.getElementById('timeskipDropdown');
    const btnTimeskip = document.getElementById('btnTimeskip');
    if (btnTimeskip && timeskipDropdown) {
      btnTimeskip.addEventListener('click', e => {
        e.stopPropagation();
        const isOpen = timeskipDropdown.classList.toggle('open');
        btnTimeskip.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        sound.click(620);
      });
      document.querySelectorAll('.timeskip-item[data-skip]').forEach(item => {
        item.addEventListener('click', e => {
          e.stopPropagation();
          const skipKey = item.dataset.skip;
          timeskipDropdown.classList.remove('open');
          btnTimeskip.setAttribute('aria-expanded', 'false');
          sound.click(680);
          if (typeof applyTimeSkip === 'function') {
            applyTimeSkip(skipKey);
          } else if (typeof window.applyTimeSkip === 'function') {
            window.applyTimeSkip(skipKey);
          }
        });
      });
      document.addEventListener('click', e => {
        if (!timeskipDropdown.contains(e.target)) {
          timeskipDropdown.classList.remove('open');
          btnTimeskip.setAttribute('aria-expanded', 'false');
        }
      });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && timeskipDropdown.classList.contains('open')) {
          timeskipDropdown.classList.remove('open');
          btnTimeskip.setAttribute('aria-expanded', 'false');
        }
      });
    }

    // --- 10. ПРЕДУСТАНОВЛЕННЫЕ СЦЕНАРИИ И ЭКСПЛУАТАЦИОННЫЕ РЕЖИМЫ ---
    function applyScenario(scenarioKey) {
      // Сброс общих флагов и картограммы выгорания
      sim.az1Tripped = false;
      sim.az1Reason = '';
      sim.az1CauseCleared = false;
      sim.az1SafetyChecked = false;
      sim.withdrawing1to9 = false;
      sim.boronMode = 0;
      sim.sprayActive = false;
      sim.ipuKdOpen = false;
      sim.primaryLeakActive = false;
      sim.bruKOpen = false;
      sim.bruAOpen = false;
      sim.saozActive = false;
      sim.saozWaterPct = 100.0;
      sim.spotActive = false;
      sim.ulrCoolingActive = false;
      sim.operationalDays = 0.0;
      sim.scramElapsedSeconds = 0.0;
      sim.criticalBoronConc = 6.20;
      sim.heatersMode = 'AUTO';
      sim.heatersPowerKW = 900;
      sim.rodCommand = 0;
      sim.rodStepTargetPct = null;
      sim.rodStepCooldownS = 0;
      sim.gridFreqHz = 50.0;
      sim.generatorConnected = true;
      sim.turbineRpm = 3000;
      sim.decayGroups = null;
      sim.delayedPrecursors = null;
      if (typeof resetSafetyState === 'function') resetSafetyState(sim);
      if (typeof initCoreCartogram === 'function') {
        initCoreCartogram();
      } else if (typeof window.initCoreCartogram === 'function') {
        window.initCoreCartogram();
      }

      // Аварии 4 и 5 начинаются с номинала: исходное событие наносится на работающий блок,
      // защиты и системы безопасности срабатывают по своим уставкам в ходе расчёта
      const startsFromNominal = scenarioKey === 'nominal' || scenarioKey === 'blackout' || scenarioKey === 'loca';

      if (startsFromNominal) {
        sim.thermalPowerMW = 3200.0;
        sim.neutronFlux = 1.0;
        sim.precursors = 1.0;
        sim.decayHeatMW = 215.0;
        sim.group10Pos = 72.4;
        sim.groups1to9Pos = 100.0;
        sim.armEnabled = true;
        sim.armTargetMW = 3200.0;
        sim.boronConc = 6.20;
        sim.iodine135 = 1.0;
        sim.xenon135 = 1.0;
        sim.fuelTempC = 680.0;
        sim.coreInletTempC = 298.6;
        sim.coreOutletTempC = 329.7;
        sim.primaryPressureMPa = 16.20;
        sim.pressurizerLevelM = 8.17;
        sim.steamHeaderPressMPa = 7.00;
        sim.feedwaterFlowPct = 100;
        sim.turbineValvePct = 100;
        sim.electricalPowerMW = 1200.0;
        sim.loops.forEach(l => {
          l.pumpOn = true; l.rpm = 1000; l.flowPct = 100; l.tHot = 329.7; l.tCold = 298.6; l.sgLevelM = 2.70; l.sgPressMPa = 7.00;
        });
        if (scenarioKey === 'nominal') {
          addLog('СЦЕНАРИЙ 1: Загружен стационарный номинальный режим энергоблока ВВЭР-1200 (100% Nном — 3200 МВт тепл. / 1200 МВт электр.).', 'ok');
        }
      } else if (scenarioKey === 'startup') {
        sim.thermalPowerMW = 96.0; // 3% Nном
        sim.neutronFlux = 0.0268;
        sim.precursors = 0.0268;
        sim.decayHeatMW = 16.0;
        sim.group10Pos = 48.0;
        sim.groups1to9Pos = 100.0;
        sim.armEnabled = true;
        sim.armTargetMW = 1600.0; // Подъем до 50% мощности
        sim.iodine135 = 0.08;
        sim.xenon135 = 0.08;
        sim.fuelTempC = 315.0;
        sim.coreInletTempC = 286.0;
        sim.coreOutletTempC = 288.0;
        sim.primaryPressureMPa = 15.80;
        sim.pressurizerLevelM = 6.97;
        sim.steamHeaderPressMPa = 6.75;
        sim.feedwaterFlowPct = 50;
        sim.turbineValvePct = 3;
        sim.electricalPowerMW = 36.0;
        sim.boronMode = -1; // Ввод дистиллята; при опускании группы №12 до 20 % сработает блокировка СБР
        const sc2Sub = Math.max(0, calcSaturationTempC(sim.primaryPressureMPa) - sim.coreOutletTempC);
        const sc2OtherRho = (sim.group10Pos - 72.4) * NUCLEAR_CONSTANTS.FEEDBACKS.ROD_WORTH_G10
          - (sim.fuelTempC - 680.0) * Math.abs(NUCLEAR_CONSTANTS.FEEDBACKS.ALPHA_DOPPLER)
          - (sim.xenon135 - 1.0) * NUCLEAR_CONSTANTS.FEEDBACKS.XENON_WORTH_FACTOR;
        sim.boronConc = typeof solveCriticalBoron === 'function'
          ? solveCriticalBoron(sim.criticalBoronConc, 0.5 * (sim.coreInletTempC + sim.coreOutletTempC), sc2Sub, sc2OtherRho)
          : 8.65;
        sim.loops.forEach(l => {
          l.pumpOn = true; l.rpm = 1000; l.flowPct = 100; l.tHot = 288.0; l.tCold = 286.0; l.sgLevelM = 2.65; l.sgPressMPa = 6.75;
        });
        addLog('СЦЕНАРИЙ 2: Подъём мощности с 3% до 50% Nном (1600 МВт) — энергетический диапазон, выше МКУ. Включен ввод чистого дистиллята и АРМ.', 'info');
      } else if (scenarioKey === 'xenon') {
        sim.thermalPowerMW = 1100.0;
        sim.neutronFlux = 0.332;
        sim.precursors = 0.332;
        sim.decayHeatMW = 110.0;
        sim.group10Pos = 86.0;
        sim.groups1to9Pos = 100.0;
        sim.armEnabled = true;
        sim.armTargetMW = 960.0; // 30% Nном
        sim.iodine135 = 1.25; // Высокий запас I-135 после сброса нагрузки со 100% до 30%
        sim.xenon135 = 1.48;  // Растущий пик Ксенона-135 (йодная яма)
        sim.fuelTempC = 435.0;
        sim.coreInletTempC = 291.0;
        sim.coreOutletTempC = 301.5;
        sim.primaryPressureMPa = 16.10;
        sim.pressurizerLevelM = 7.67;
        sim.steamHeaderPressMPa = 6.90;
        sim.feedwaterFlowPct = 35;
        sim.turbineValvePct = 32;
        sim.electricalPowerMW = 360.0;
        sim.boronMode = -1;
        const sc3Sub = Math.max(0, calcSaturationTempC(sim.primaryPressureMPa) - sim.coreOutletTempC);
        const sc3OtherRho = (sim.group10Pos - 72.4) * NUCLEAR_CONSTANTS.FEEDBACKS.ROD_WORTH_G10
          - (sim.fuelTempC - 680.0) * Math.abs(NUCLEAR_CONSTANTS.FEEDBACKS.ALPHA_DOPPLER)
          - (sim.xenon135 - 1.0) * NUCLEAR_CONSTANTS.FEEDBACKS.XENON_WORTH_FACTOR;
        sim.boronConc = typeof solveCriticalBoron === 'function'
          ? solveCriticalBoron(sim.criticalBoronConc, 0.5 * (sim.coreInletTempC + sim.coreOutletTempC), sc3Sub, sc3OtherRho)
          : 5.95;
        sim.loops.forEach(l => {
          l.pumpOn = true; l.rpm = 1000; l.flowPct = 100; l.tHot = 301.5; l.tCold = 291.0; l.sgLevelM = 2.70; l.sgPressMPa = 6.90;
        });
        addLog('СЦЕНАРИЙ 3: Ксеноновый переходный процесс (разгрузка со 100% до 30% Nном). Удерживайте критичность разбавлением борной кислоты!', 'warn');
      }

      if (typeof syncPrimaryMassAndBoron === 'function') syncPrimaryMassAndBoron(sim);

      if (scenarioKey === 'blackout') {
        addLog('СЦЕНАРИЙ 4: Полное обесточивание с номинальной мощности. Наблюдайте: АЗ-1, выбег ГЦНА и естественная циркуляция, открытие СПОТ ПГ, работа ИПУ ПГ.', 'warn');
        startBlackout();
      } else if (scenarioKey === 'loca') {
        addLog('СЦЕНАРИЙ 5: Течь 1-го контура Ду 200 с номинальной мощности (проектная авария). Наблюдайте: АЗ-1, сигнал САОЗ, насыщение контура, ВД → ГЕ-1 → НД, рост давления в ГО и спринклер.', 'danger');
        startLoca(NUCLEAR_CONSTANTS.LOCA.BREAK_D_SCENARIO_M);
      }
      sim.subcoolingMarginC = Math.max(0, calcSaturationTempC(sim.primaryPressureMPa) - sim.coreOutletTempC);
      updateDOMTelemetry();
      sampleCharts(performance.now(), true);
      renderCanvas(0.016);
      if (typeof window.refreshControlsPanel === 'function') window.refreshControlsPanel();
      if (window.SvbuHMI && typeof window.SvbuHMI.refresh === 'function') window.SvbuHMI.refresh(true);
    }

    const scenarioSelect = document.getElementById('scenarioSelect');
    if (scenarioSelect) {
      scenarioSelect.addEventListener('change', e => {
        applyScenario(e.target.value);
        showScenarioBrief(e.target.value);
        sound.click(640);
      });
    }

    // Брифинг сценария: исходное состояние, суть процесса, задача оператора
    const SCENARIO_BRIEFS = {
      nominal: {
        title: '1. Номинальный режим',
        start: '100 % Nном: 3200 МВт тепловых, 1200 МВт электрических, работают 4 ГЦНА. АРМ держит мощность рабочей группой №12 (Н ≈ 270 см).',
        process: 'Стационарный режим: P1 = 16,2 МПа, T на входе / выходе 298,6 / 329,7 °C, P2 = 7,0 МПа. Баланс энергии реактор — ПГ — турбина сходится.',
        task: 'Изучить связь параметров и проверить реакцию блока на возмущения: изменить уставку АРМ, отключить один ГЦНА, нажать АЗ-1.'
      },
      startup: {
        title: '2. Подъём мощности 3 → 50 % Nном',
        start: '3 % Nном, ксенона почти нет, бор 9,29 г/кг, турбина на 3 %. Группа №12 на 48 %.',
        process: 'АРМ поднимает мощность до 1600 МВт, СБР вводит дистиллят, турбина набирает нагрузку вслед за АРМ (3 %/мин). Избыток пара сбрасывает БРУ-К.',
        task: 'Следить за положением группы №12 и реактивностью; остановить разбавление, когда мощность выйдет на уставку. При опускании группы №12 до 20 % разбавление блокируется автоматически.'
      },
      xenon: {
        title: '3. Ксеноновое отравление после разгрузки',
        start: 'Мощность только что снижена со 100 до 30 % Nном. Запас I-135 большой, Xe-135 растёт — йодная яма.',
        process: 'Нарастающий ксенон вносит отрицательную реактивность; АРМ выводит группу №12, чтобы удержать 960 МВт. Максимум отравления — примерно через 7–8 ч.',
        task: 'Удержать 30 % Nном, не допуская выхода группы №12 на верхний концевик; при нехватке хода — разбавление. Глубину ямы оценить таймскипом +8 ч.'
      },
      blackout: {
        title: '4. Полное обесточивание',
        start: 'Номинал 100 %. Исходное событие — потеря всех источников переменного тока, включая резервные дизель-генераторы.',
        process: 'АЗ-1, выбег ГЦНА и переход на естественную циркуляцию; ПЭН, ТЭНы КД и активные системы без питания. Остаточное тепло отводит СПОТ ПГ в баки БАОТ, давление пара ограничивают ИПУ ПГ.',
        task: 'Убедиться, что зона охлаждается только пассивными системами: следить за запасом до кипения, уровнем КД и темпом расхолаживания (не более 60 °C/ч).'
      },
      loca: {
        title: '5. Течь 1-го контура Ду 200',
        start: 'Номинал 100 %. Исходное событие — разрыв эквивалентным диаметром Ду 200 на холодной нитке петли 1.',
        process: 'Падение P1 → АЗ-1 → сигнал САОЗ → насыщение контура → САОЗ ВД (P1 < 7,9 МПа) → ГЕ-1 (< 5,9 МПа) → САОЗ НД (< 2,45 МПа). Давление в ГО растёт, спринклер включается при 0,13 МПа.',
        task: 'Проследить порядок срабатываний в журнале, запас воды в контуре и давление в ГО. Для малой течи (кнопка «Течь» на БЩУ, Ду 100) — расхолодить блок через БРУ-А, чтобы довести P1 до уставок ГЕ-1 и НД.'
      }
    };
    const briefEl = document.getElementById('scenarioBrief');
    function showScenarioBrief(key) {
      const b = SCENARIO_BRIEFS[key];
      if (!b || !briefEl) return;
      document.getElementById('scenarioBriefTitle').textContent = b.title;
      document.getElementById('scenarioBriefStart').textContent = b.start;
      document.getElementById('scenarioBriefProcess').textContent = b.process;
      document.getElementById('scenarioBriefTask').textContent = b.task;
      briefEl.hidden = false;
    }
    window.showScenarioBrief = showScenarioBrief;
    const briefBtn = document.getElementById('btnScenarioBrief');
    if (briefBtn) {
      briefBtn.addEventListener('click', () => {
        if (briefEl && !briefEl.hidden) briefEl.hidden = true;
        else showScenarioBrief(scenarioSelect ? scenarioSelect.value : 'nominal');
      });
    }
    const briefClose = document.getElementById('btnScenarioBriefClose');
    if (briefClose) briefClose.addEventListener('click', () => { briefEl.hidden = true; });

    // --- 11. ГЛАВНЫЙ ЦИКЛ СИМУЛЯЦИИ (60 FPS) ---
    let lastFrameTime = performance.now();

    function mainLoop(now) {
      const dtReal = (now - lastFrameTime) / 1000.0;
      lastFrameTime = now;

      stepPhysics(dtReal);
      updateDOMTelemetry();
      sampleCharts(now);
      renderCanvas(dtReal);
      sound.updateContinuous();

      requestAnimationFrame(mainLoop);
    }

    window.onload = function () {
      applyHashRoute();
      resizeSimCanvas();
      addLog('Система верхнего блочного уровня БЩУ ВВЭР-1200 (проект В-491, ЛАЭС-2) успешно инициализирована.', 'ok');
      addLog('Энергоблок работает в стационарном номинальном режиме: Nтепл = 3200 МВт, Nэлектр = 1200 МВт, P₁ = 16,2 МПа, Гр.12 ОР СУЗ = 72.4% (~270 см).', 'info');
      requestAnimationFrame(mainLoop);
    };

// -----------------------------------------------------------------------------
// ЯВНЫЙ ЭКСПОРТ В ГЛОБАЛЬНЫЙ ОБЪЕКТ WINDOW
// -----------------------------------------------------------------------------
window.sound = typeof sound !== 'undefined' ? sound : null;
window.cam = typeof cam !== 'undefined' ? cam : null;
window.simCanvas = typeof simCanvas !== 'undefined' ? simCanvas : null;
window.ctx = typeof ctx !== 'undefined' ? ctx : null;
window.canvasContainer = typeof canvasContainer !== 'undefined' ? canvasContainer : null;
window.tooltipEl = typeof tooltipEl !== 'undefined' ? tooltipEl : null;
window.activeHotspots = typeof activeHotspots !== 'undefined' ? activeHotspots : null;
window.addLog = typeof addLog !== 'undefined' ? addLog : null;
window.setSystemsSubMode = typeof setSystemsSubMode !== 'undefined' ? setSystemsSubMode : null;
window.zoomCanvasAtClientPoint = typeof zoomCanvasAtClientPoint !== 'undefined' ? zoomCanvasAtClientPoint : null;
window.activateViewMode = typeof activateViewMode !== 'undefined' ? activateViewMode : null;
window.applyHashRoute = typeof applyHashRoute !== 'undefined' ? applyHashRoute : null;
window.updateUrlHash = typeof updateUrlHash !== 'undefined' ? updateUrlHash : null;
window.renderCanvas = typeof renderCanvas !== 'undefined' ? renderCanvas : null;
window.updateDOMTelemetry = typeof updateDOMTelemetry !== 'undefined' ? updateDOMTelemetry : null;
window.sampleCharts = typeof sampleCharts !== 'undefined' ? sampleCharts : null;
window.applyScenario = typeof applyScenario !== 'undefined' ? applyScenario : null;
window.openTheoryDrawer = typeof openTheoryDrawer !== 'undefined' ? openTheoryDrawer : null;
window.switchTheoryTab = typeof switchTheoryTab !== 'undefined' ? switchTheoryTab : null;
window.mainLoop = typeof mainLoop !== 'undefined' ? mainLoop : null;
