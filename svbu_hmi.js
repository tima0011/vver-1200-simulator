/* ============================================================================
   svbu_hmi.js — ReactorLab // Единый пульт СВБУ БЩУ ВВЭР-1200 (В-491, ЛАЭС-2)
   Архитектура:
   - Единый стартовый Overview (встроенный разрез ГО + Машзал + 3-й контур)
   - Переход в любую из 3 полноэкранных зон одним кликом + кнопка «← В обзор»
   - Верхняя оперативная полоса с 6 KPI, баннером сигнализации и 2-шаговым АЗ-1
   - Правая стойка: ОДУ, 18 табло, Тренды/#eventLog, Реестр (59 позиций)
   Физика считается только в physics_engine.js.
   ============================================================================ */
(function () {
  'use strict';

  const REFRESH_MS = 200;
  const NOMINAL_POWER_MW = 3200.0;
  const CORE_HEIGHT_CM = 373.0;
  const KD_MAX_M = 11.2;
  const SG_MAX_M = 3.6;

  const S = () => (typeof window.sim !== 'undefined' ? window.sim : {});
  const fx = (v, d = 1) => (typeof v === 'number' && isFinite(v) ? v.toFixed(d).replace('.', ',') : '—');
  const notify = (msg, type = 'info') => { if (typeof window.addLog === 'function') window.addLog(msg, type); };
  const clickTone = (freq = 610) => { if (window.sound && typeof window.sound.click === 'function') window.sound.click(freq); };

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  // Маппинг позиций разреза ГО (containment_view.js) к фейсплейтам ОДУ
  const CONTAINMENT_FACEPLATE_MAP = {
    1: 'reactor',
    2: 'sg',
    3: 'rcp',
    4: 'pressurizer',
    5: 'eccs',
    10: 'eccs',
    11: 'eccs',
    12: 'eccs',
    13: 'boron',
    14: 'boron',
    19: 'pressurizer',
    20: 'ulr',
    26: 'sg',
    27: 'sg',
    28: 'spot',
    29: 'spot',
    30: 'spot'
  };

  // Переходы между зонами из инспектора ОДУ
  const CONTAINMENT_LINKS = {
    1: { view: 'core', label: '↗ Открыть картограмму 163 ТВС' },
    2: { sub: 'turbine', n: 1, label: '↗ Паропроводы 1LBA в Машзале' },
    10: { sub: 'cooling', n: 10, label: '↗ Промконтур СБ в 3-м контуре' }
  };

  const ZONE_TITLES = {
    overview: 'Обзор энергоблока В-491',
    cross: 'Реакторное отделение (ГО) · 30 поз.',
    turbine: 'Машинный зал (2-й контур) · 18 поз.',
    cooling: 'Градирня и 3-й контур · 11 поз.'
  };

  function stateFor(value, warn, danger) {
    if (danger(value)) return 'danger';
    return warn(value) ? 'warn' : '';
  }

  function minDnbr() {
    if (typeof coreAssemblies === 'undefined' || typeof updateAssemblyTelemetry !== 'function') return 2.0;
    return coreAssemblies.reduce((acc, a) => {
      updateAssemblyTelemetry(a, S());
      return Math.min(acc, a.dnbr);
    }, Infinity);
  }

  // 18 табло сигнализации (сверены с исходным БЩУ и PROJECT_MAP.md)
  const ALARMS = [
    { label: 'АЗ-1', target: { sub: 'cross', n: 1 }, check: (s) => (s.az1Tripped ? 'danger' : '') },
    { label: 'Nтепл > 102%', target: { sub: 'cross', n: 1 }, check: (s) => stateFor(s.thermalPowerMW, (v) => v > 3264, (v) => v > 3360) },
    { label: 'Давление 1-го контура', target: { sub: 'cross', n: 4 }, check: (s) => stateFor(s.primaryPressureMPa, (v) => v > 16.8 || v < 15.4, (v) => v > 17.6 || v < 14.0) },
    { label: 'Запас до кипения', target: { sub: 'cross', n: 1 }, check: (s) => stateFor(s.subcoolingMarginC, (v) => v < 12, (v) => v < 7) },
    { label: 'DNBR', target: { sub: 'cross', n: 1 }, check: () => stateFor(minDnbr(), (v) => v < 1.5, (v) => v < 1.3) },
    { label: 'Уровень КД', target: { sub: 'cross', n: 4 }, check: (s) => stateFor(s.pressurizerLevelM, (v) => v < 4.6 || v > 10.0, (v) => v < 3.5) },
    { label: 'Уровень ПГ', target: { sub: 'cross', n: 2 }, check: (s) => stateFor(Math.min(...(s.loops || [{ sgLevelM: 2.7 }]).map((l) => l.sgLevelM)), (v) => v < 2.4, (v) => v <= 1.8) },
    { label: 'Давление пара', target: { sub: 'turbine', n: 1 }, check: (s) => stateFor(s.steamHeaderPressMPa, (v) => v > 7.3 || v < 6.0, (v) => v > 8.2 || v < 4.5) },
    { label: 'ГЦНА отключён', target: { sub: 'cross', n: 3 }, check: (s) => ((s.loops || []).some((l) => !l.pumpOn) ? 'danger' : '') },
    { label: 'ПЭН', target: { sub: 'turbine', n: 17 }, check: (s) => stateFor(s.feedwaterFlowPct, (v) => v < 50, (v) => v < 10) },
    { label: 'ИПУ КД открыт', target: { sub: 'cross', n: 19 }, check: (s) => (s.ipuKdOpen ? 'danger' : '') },
    { label: 'БРУ открыт', target: { sub: 'turbine', n: 5 }, check: (s) => (s.bruKOpen || s.bruAOpen ? 'warn' : '') },
    { label: 'ИПУ ПГ открыт', target: { sub: 'turbine', n: 3 }, check: (s) => (s.ipuSg1Open || s.ipuSg2Open ? 'danger' : '') },
    { label: 'Течь 1-го контура', target: { sub: 'cross', n: 1 }, check: (s) => (s.primaryLeakActive ? 'danger' : '') },
    { label: 'САОЗ в работе', target: { sub: 'cross', n: 5 }, check: (s) => (s.saozActive ? 'danger' : '') },
    { label: 'Давление в ГО', target: { sub: 'cross', n: 17 }, check: (s) => stateFor(s.containmentPressMPa || 0.1, (v) => v > 0.11, (v) => v > 0.13) },
    { label: 'Спринклер', target: { sub: 'cross', n: 9 }, check: (s) => (s.sprinklerActive ? 'danger' : '') },
    { label: 'СПОТ в работе', target: { sub: 'cross', n: 30 }, check: (s) => (s.spotActive ? 'warn' : '') }
  ];

  // Состояние UI оболочки СВБУ
  const ui = {
    initialized: false,
    dockTab: 'odu',          // 'odu' | 'alarms' | 'trends' | 'registry'
    mobilePane: 'scheme',    // 'scheme' | 'odu' | 'alarms' | 'trends' | 'registry'
    zoneSelections: {
      cross: { n: null, card: null },
      turbine: { n: null, card: null },
      cooling: { n: null, card: null }
    },
    registryQuery: '',
    oduUpdaters: [],
    topUpdaters: [],
    alarmUpdaters: [],
    lastOduKey: '',
    mountedSub: ''
  };

  let shellEl, topStripEl, mobileTabsEl, mimicHostEl, dockEl, tooltipEl;
  let overviewStageEl, overviewCanvasEl, ovConnectorSvgEl, ovMobileZonesEl;
  let ovSlotCrossEl, ovSlotTurbineEl, ovSlotCoolingEl;
  let turbineZone = null;
  let coolingZone = null;
  let oduPaneEl, alarmsPaneEl, trendsPaneEl, registryPaneEl;
  let crossRegMountEl, turbineRegMountEl, coolingRegMountEl, overviewRegMountEl;
  let tabBadgeEl, mobileTabBadgeEl, alarmBannerEl, alarmBannerTextEl;
  let dockTabBtns = {};
  let mobileTabBtns = {};
  let eventLogEl = null;

  function isMobileSvbu() {
    const w = window.innerWidth || 0;
    const h = window.innerHeight || 0;
    if (w > 960) return false;
    if (h <= 500 && w >= 740) return false; // ландшафтный телефон: 2 колонки
    return true;
  }

  // ---------- Вспомогательные строители контролов (без inline-скриптов) ----------
  function makeCard(parent, title) {
    const card = el('section', 'svbu-card');
    if (title) card.appendChild(el('h4', 'svbu-card-title', title));
    parent.appendChild(card);
    return card;
  }

  function addReadout(parent, label, read, list) {
    const box = el('div', 'svbu-read');
    box.appendChild(el('span', 'svbu-read-k', label));
    const val = el('b', 'svbu-read-v');
    box.appendChild(val);
    parent.appendChild(box);
    list.push(() => {
      const res = read();
      const d = typeof res === 'object' ? res : { text: res };
      if (val.textContent !== d.text) val.textContent = d.text;
      val.dataset.state = d.state || '';
    });
  }

  function addButton(parent, label, onPress, cfg = {}, list) {
    const btn = el('button', 'svbu-btn' + (cfg.className ? ' ' + cfg.className : ''), label);
    btn.type = 'button';
    if (cfg.id) btn.id = cfg.id;
    btn.addEventListener('click', () => {
      onPress();
      clickTone(cfg.tone || 610);
      refresh(true);
    });
    parent.appendChild(btn);
    if (cfg.update) list.push(() => cfg.update(btn));
    return btn;
  }

  function addToggle(parent, label, isOn, setOn, cfg = {}, list) {
    return addButton(parent, label, () => setOn(!isOn()), {
      ...cfg,
      update: (btn) => {
        btn.classList.toggle('on', Boolean(isOn()));
        if (cfg.update) cfg.update(btn);
      }
    }, list);
  }

  function addSegmented(parent, options, current, choose, list) {
    const row = el('div', 'svbu-segment');
    options.forEach(([val, lbl]) => {
      addButton(row, lbl, () => choose(val), {
        update: (btn) => btn.classList.toggle('on', current() === val)
      }, list);
    });
    parent.appendChild(row);
  }

  function addSlider(parent, cfg, list) {
    const wrap = el('label', 'svbu-slider');
    const head = el('span', 'svbu-slider-head');
    head.appendChild(el('span', '', cfg.label));
    const valTxt = el('b');
    head.appendChild(valTxt);
    wrap.appendChild(head);

    const input = el('input');
    input.type = 'range';
    input.min = cfg.min;
    input.max = cfg.max;
    input.step = cfg.step;
    wrap.appendChild(input);
    parent.appendChild(wrap);

    let dragging = false;
    input.addEventListener('pointerdown', () => { dragging = true; });
    window.addEventListener('pointerup', () => { dragging = false; });
    input.addEventListener('input', () => {
      cfg.write(Number(input.value));
      valTxt.textContent = cfg.format(Number(input.value));
    });
    input.addEventListener('change', () => {
      if (cfg.logMessage) notify(cfg.logMessage(Number(input.value)));
    });
    list.push(() => {
      if (cfg.isDisabled) input.disabled = cfg.isDisabled();
      if (dragging) return;
      const v = cfg.read();
      input.value = v;
      valTxt.textContent = cfg.format(v);
    });
  }

  function addBar(parent, label, read, ticks = [], list) {
    const box = el('div', 'svbu-bar');
    const head = el('span', 'svbu-slider-head');
    head.appendChild(el('span', '', label));
    const valTxt = el('b');
    head.appendChild(valTxt);
    box.appendChild(head);

    const track = el('div', 'svbu-bar-track');
    const fill = el('div', 'svbu-bar-fill');
    track.appendChild(fill);
    ticks.forEach((tk) => {
      const m = el('span', 'svbu-bar-tick' + (tk.limit ? ' is-limit' : ''));
      m.style.left = `${Math.max(0, Math.min(100, tk.pct))}%`;
      if (tk.title) m.title = tk.title;
      track.appendChild(m);
    });
    box.appendChild(track);
    parent.appendChild(box);

    list.push(() => {
      const d = read();
      if (valTxt.textContent !== d.text) valTxt.textContent = d.text;
      fill.style.width = `${Math.max(0, Math.min(100, d.pct))}%`;
      fill.dataset.state = d.state || '';
    });
  }

  function addHoldBtn(parent, label, direction, list) {
    const btn = el('button', 'svbu-btn svbu-btn-hold', label);
    btn.type = 'button';
    const release = () => {
      S().rodCommand = 0;
      btn.classList.remove('on');
    };
    btn.addEventListener('pointerdown', (e) => {
      if (S().armEnabled || S().az1Tripped) return;
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (_err) {}
      S().rodCommand = direction;
      btn.classList.add('on');
      clickTone(540);
    });
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
    btn.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') release(); });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    parent.appendChild(btn);
    list.push(() => { btn.disabled = Boolean(S().armEnabled || S().az1Tripped); });
  }

  // ---------- Построение блоков ОДУ по ключу фейсплейта ----------
  function appendFaceplateControls(parent, fpKey, list) {
    const s = S;
    if (fpKey === 'reactor') {
      const arm = makeCard(parent, 'Регулятор мощности АРМ и группа №12');
      addToggle(arm, 'АРМ', () => s().armEnabled, (on) => {
        if (s().az1Tripped) return;
        if (on && (s().groups1to9Pos || 0) < 99.5) {
          notify('БЛОКИРОВКА (НП-082-07 п. 2.3.2.7): сначала взведите группы АЗ №1–11 на верхние концевики.', 'warn');
          return;
        }
        s().armEnabled = on;
        s().rodCommand = 0;
        notify(on ? 'АРМ включён: мощность поддерживается рабочей группой №12.' : 'АРМ отключён: группа №12 под ручным управлением.', on ? 'ok' : 'warn');
      }, {
        id: 'btnARM',
        update: (btn) => {
          btn.disabled = s().az1Tripped || ((s().groups1to9Pos || 0) < 99.5 && !s().armEnabled);
          btn.textContent = s().armEnabled ? 'АРМ: ВКЛЮЧЁН' : 'АРМ: ОТКЛЮЧЁН';
        }
      }, list);
      addSlider(arm, {
        label: 'Уставка мощности',
        min: 960, max: 3328, step: 16,
        read: () => s().armTargetMW,
        write: (v) => {
          s().armTargetMW = v;
          if (!s().az1Tripped) s().turbineValvePct = Math.min(100, v / NOMINAL_POWER_MW * 100);
        },
        format: (v) => `${(v / NOMINAL_POWER_MW * 100).toFixed(0)} % (${Math.round(v)} МВт)`,
        isDisabled: () => !s().armEnabled,
        logMessage: (v) => `Уставка АРМ: ${v.toFixed(0)} МВт.`
      }, list);

      addBar(arm, 'Рабочая группа №12', () => ({
        text: `${fx(s().group10Pos, 1)} % (${Math.round((s().group10Pos || 0) / 100 * CORE_HEIGHT_CM)} см)`,
        pct: s().group10Pos || 0,
        state: (s().group10Pos || 0) <= 20 ? 'warn' : ''
      }), [
        { pct: 20, limit: true, title: 'Блокировка СБР: 20 % (◇)' },
        { pct: 72.4, title: 'Номинал: 72,4 % (~270 см)' }
      ], list);
      const holdRow = el('div', 'svbu-row');
      arm.appendChild(holdRow);
      addButton(holdRow, 'Шаг вверх (+0,54 %)', () => {
        if (typeof window.requestRodStepUp === 'function') window.requestRodStepUp();
      }, {
        id: 'btnRodStepUp',
        className: 'svbu-btn-step',
        update: (btn) => {
          const cur = s();
          const armed = (cur.groups1to9Pos || 0) >= 99.5;
          const moving = cur.rodStepTargetPct !== null && typeof cur.rodStepTargetPct === 'number';
          const cd = cur.rodStepCooldownS || 0;
          btn.disabled = Boolean(cur.armEnabled || cur.az1Tripped || !armed || moving || cd > 0 || (cur.group10Pos || 0) >= 100);
          if (!armed && !cur.az1Tripped) {
            btn.textContent = 'Шаг +ρ (блок. АЗ)';
            btn.title = 'Взведите группы АЗ №1–11 (НП-082-07 п. 2.3.2.7)';
          } else if (moving) {
            btn.textContent = 'Ход шага…';
            btn.title = 'Выполняется дискретный шаг ШЭМ-3 (20 мм)';
          } else if (cd > 0) {
            btn.textContent = `Пауза ${fx(cd, 1)} с`;
            btn.title = 'Межшаговая пауза (НП-082-07 п. 2.3.3.14)';
          } else {
            const stepDeltaPct = Math.min(0.54, Math.max(0, 100 - (cur.group10Pos || 0)));
            const stepPcm = stepDeltaPct * 9.5;
            btn.textContent = 'Шаг вверх (+0,54 %)';
            btn.title = `1 шаг ШЭМ-3 (20 мм ≈ +${fx(stepPcm, 1)} pcm, пауза 2,5 с)`;
          }
        }
      }, list);
      addHoldBtn(holdRow, 'Вниз (−ρ)', -1, list);
      const stepHint = el('p', 'svbu-note svbu-step-hint');
      arm.appendChild(stepHint);
      list.push(() => {
        const cur = s();
        const armed = (cur.groups1to9Pos || 0) >= 99.5;
        const pos12 = cur.group10Pos || 0;
        const stepDeltaPct = Math.min(0.54, Math.max(0, 100 - pos12));
        const stepPcm = stepDeltaPct * 9.5;
        let tone = 'info';
        let text;
        if (cur.az1Tripped) {
          tone = 'warn';
          text = 'АЗ-1 активна — пройдите шаги 1–3 восстановления ниже.';
        } else if (!armed) {
          tone = 'warn';
          text = 'Ввод +ρ заблокирован: сначала взведите группы АЗ №1–11 до 100 % (п. 2.3.2.7).';
        } else if (cur.armEnabled) {
          tone = 'muted';
          text = `Управляет АРМ (уставка ${Math.round(cur.armTargetMW || 0)} МВт). Для ручного шага отключите АРМ.`;
        } else if (stepDeltaPct < 0.01) {
          tone = 'warn';
          text = 'Группа №12 на верхнем упоре (100 %) — дальше вводите +ρ разбавлением (СБР) или включите АРМ.';
        } else if (pos12 >= 85) {
          tone = 'info';
          text = `1\u00A0шаг = +${fx(stepDeltaPct, 2)}\u00A0% (+${fx(stepPcm, 1)}\u00A0pcm), пауза 2,5\u00A0с. Группа №\u00A012 близка к верху — переходите на СБР или АРМ.`;
        } else if ((cur.thermalPowerMW || 0) >= 160) {
          tone = 'info';
          text = `1\u00A0шаг = +${fx(stepDeltaPct, 2)}\u00A0% (+${fx(stepPcm, 1)}\u00A0pcm), пауза 2,5\u00A0с. На мощности >\u00A05\u00A0% удобнее передать управление АРМ.`;
        } else {
          tone = 'info';
          text = `1\u00A0шаг ШЭМ-3 = +${fx(stepDeltaPct, 2)}\u00A0% (+${fx(stepPcm, 1)}\u00A0pcm), пауза 2,5\u00A0с (п.\u00A02.3.3.14). При росте N переходите на СБР или АРМ.`;
        }
        if (stepHint.dataset.tone !== tone) stepHint.dataset.tone = tone;
        if (stepHint.textContent !== text) stepHint.textContent = text;
      });

      // Пошаговая карточка восстановления после АЗ-1 (НП-082-07 п. 2.3.2.5, 2.3.3.15, 4.7)
      const recCard = el('section', 'svbu-card svbu-recovery-card');
      recCard.appendChild(el('h4', 'svbu-card-title', 'Восстановление после АЗ-1 (НП-082-07)'));
      const recReason = el('p', 'svbu-note svbu-rec-reason');
      recCard.appendChild(recReason);
      const recConds = el('div', 'svbu-rec-conds');
      recCard.appendChild(recConds);
      const recSteps = el('div', 'svbu-step-list');
      recCard.appendChild(recSteps);

      addButton(recSteps, '1. Причина устранена (п. 4.7)', () => {
        if (typeof window.confirmAz1CauseCleared === 'function') window.confirmAz1CauseCleared();
      }, {
        className: 'svbu-step-btn',
        update: (btn) => {
          const st = typeof window.getAz1RecoveryStatus === 'function' ? window.getAz1RecoveryStatus(s()) : null;
          if (!st) return;
          btn.disabled = !st.canConfirmCause || st.causeCleared;
          btn.classList.toggle('is-done', st.causeCleared);
          btn.textContent = st.causeCleared ? '1. ✓ Причина устранена' : '1. Причина устранена (п. 4.7)';
        }
      }, list);
      addButton(recSteps, '2. Диагностика СБ и подкритичности (п. 2.3.2.5)', () => {
        if (typeof window.runAz1SafetyDiagnostic === 'function') window.runAz1SafetyDiagnostic();
      }, {
        className: 'svbu-step-btn',
        update: (btn) => {
          const st = typeof window.getAz1RecoveryStatus === 'function' ? window.getAz1RecoveryStatus(s()) : null;
          if (!st) return;
          btn.disabled = !st.canRunDiag || st.safetyChecked;
          btn.classList.toggle('is-done', st.safetyChecked);
          btn.textContent = st.safetyChecked ? '2. ✓ Диагностика СБ выполнена' : '2. Диагностика СБ и подкрит. (п. 2.3.2.5)';
        }
      }, list);
      addButton(recSteps, '3. Снять блокировку АЗ-1', () => {
        if (typeof window.unlatchAz1 === 'function') window.unlatchAz1();
      }, {
        className: 'svbu-step-btn',
        update: (btn) => {
          const st = typeof window.getAz1RecoveryStatus === 'function' ? window.getAz1RecoveryStatus(s()) : null;
          if (!st) return;
          btn.disabled = !st.canUnlatch;
          btn.classList.toggle('is-done', !st.tripped);
          btn.textContent = !st.tripped ? '3. ✓ Защёлка снята — взведите АЗ №1–11' : '3. Снять блокировку АЗ-1';
        }
      }, list);
      parent.appendChild(recCard);
      list.push(() => {
        const cur = s();
        const showRec = Boolean(cur.az1Tripped || (cur.groups1to9Pos || 0) < 99.5);
        recCard.hidden = !showRec;
        if (!showRec) return;
        const st = typeof window.getAz1RecoveryStatus === 'function' ? window.getAz1RecoveryStatus(cur) : null;
        if (!st) return;
        recReason.textContent = st.tripped ? `Причина АЗ-1: ${st.reason}` : 'АЗ-1 снята. Выведите группы АЗ №1–11 на 100 % перед любым вводом +ρ (п. 2.3.3.15).';
        const pill = (ok, txt) => `<span class="svbu-cond-pill ${ok ? 'is-ok' : 'is-bad'}">${ok ? '✓' : '✕'} ${txt}</span>`;
        const nextHtml = `${pill(st.noLeak, 'Нет течи')}${pill(st.hasPower, 'СН есть')}${pill(st.pOk, 'P₁<17,5')}${pill(st.subcoolOk, 'ΔT>8°')}`;
        if (recConds.innerHTML !== nextHtml) recConds.innerHTML = nextHtml;
      });

      const azCard = makeCard(parent, 'Группы АЗ №1–11 и борное регулирование');
      addBar(azCard, 'Группы АЗ №1–11', () => ({
        text: `${fx(s().groups1to9Pos, 1)} %`,
        pct: s().groups1to9Pos || 0,
        state: (s().groups1to9Pos || 0) < 100 ? 'warn' : ''
      }), [{ pct: 100, title: 'Верхние концевики 100 %' }], list);
      addToggle(azCard, 'Взвести на концевики', () => s().withdrawing1to9, (on) => {
        if (s().az1Tripped || s().groups1to9Pos >= 100) return;
        s().withdrawing1to9 = on;
        notify(on ? 'Подъём групп АЗ №1–11 на верхние концевики.' : 'Подъём групп АЗ остановлен.');
      }, { update: (btn) => { btn.disabled = s().az1Tripped || s().groups1to9Pos >= 100; } }, list);

      const borReads = el('div', 'svbu-reads');
      azCard.appendChild(borReads);
      addReadout(borReads, 'H₃BO₃ (KBA)', () => `${fx(s().boronConc, 3)} г/кг`, list);
      addReadout(borReads, 'Xe-135 (отн.)', () => fx(s().xenon135, 2), list);
      addSegmented(azCard, [[1, 'Концентрат (−ρ)'], [0, 'Стоп'], [-1, 'Дистиллят (+ρ)']], () => s().boronMode, (m) => {
        if (m === -1 && (s().az1Tripped || (s().groups1to9Pos || 0) < 99.5)) {
          notify('БЛОКИРОВКА (НП-082-07 п. 2.3.2.7): ввод дистиллята запрещён до снятия АЗ-1 и взведения групп АЗ №1–11.', 'warn');
          return;
        }
        s().boronMode = m;
        notify(m === 1 ? 'Ввод концентрата борной кислоты.' : (m === -1 ? 'Ввод дистиллята.' : 'Водообмен остановлен.'));
      }, list);
      return;
    }

    if (fpKey === 'rcp') {
      const c = makeCard(parent, 'Главные циркуляционные насосы ГЦНА-1391');
      const r = el('div', 'svbu-reads');
      c.appendChild(r);
      addReadout(r, 'Расход G₁К', () => {
        const avg = (s().loops || []).reduce((acc, l) => acc + (l.flowPct || 0), 0) / 400;
        return `${Math.round(88000 * avg).toLocaleString('ru-RU')} м³/ч`;
      }, list);
      addReadout(r, 'Запас до кипения', () => ({
        text: `${fx(s().subcoolingMarginC, 1)} °C`,
        state: stateFor(s().subcoolingMarginC, (v) => v < 12, (v) => v < 7)
      }), list);
      const grid = el('div', 'svbu-grid-2');
      c.appendChild(grid);
      (s().loops || []).forEach((loop, idx) => {
        addToggle(grid, `ГЦНА-${idx + 1}`, () => loop.pumpOn, (on) => {
          loop.pumpOn = on;
          notify(`ГЦНА-${idx + 1} ${on ? 'включён' : 'отключён'}.`, on ? 'info' : 'warn');
        }, {
          className: 'equip',
          update: (btn) => {
            const coast = !loop.pumpOn && (loop.rpm || 0) > 40;
            btn.classList.toggle('coastdown', coast);
            btn.textContent = `ГЦНА-${idx + 1} · ${Math.round(loop.rpm)}`;
          }
        }, list);
      });
      c.appendChild(el('p', 'svbu-note', 'Подача каждого ГЦНА 22 600 м³/ч, напор 0,624 МПа ([КН]/[Р9]). Выбег τ = 30 с (◇).'));
      return;
    }

    if (fpKey === 'pressurizer') {
      const c = makeCard(parent, 'Компенсатор давления КД (79 м³)');
      const r = el('div', 'svbu-reads');
      c.appendChild(r);
      addReadout(r, 'Давление P₁', () => ({
        text: `${fx(s().primaryPressureMPa, 2)} МПа`,
        state: stateFor(s().primaryPressureMPa, (v) => v > 16.8 || v < 15.4, (v) => v > 17.6 || v < 14.0)
      }), list);
      addReadout(r, 'Мощность ТЭН', () => `${Math.round(s().heatersPowerKW || 0)} кВт`, list);
      addBar(c, 'Уровень в КД', () => ({
        text: `${fx(s().pressurizerLevelM, 2)} м`,
        pct: ((s().pressurizerLevelM || 0) / KD_MAX_M) * 100,
        state: stateFor(s().pressurizerLevelM, (v) => v < 4.6 || v > 10.0, (v) => v < 3.5)
      }), [
        { pct: (3.5 / KD_MAX_M) * 100, limit: true, title: 'Нижний предел 3,5 м (◇)' },
        { pct: (8.17 / KD_MAX_M) * 100, title: 'Номинал 8,17 ± 0,15 м ([Р9])' },
        { pct: (10.0 / KD_MAX_M) * 100, limit: true, title: 'Верхний предел 10,0 м' }
      ], list);
      addSegmented(c, [['AUTO', 'ТЭНы Авто'], ['ON', 'ТЭНы Вкл'], ['OFF', 'ТЭНы Откл']], () => s().heatersMode, (m) => {
        s().heatersMode = m;
        notify(`ТЭНы КД: режим ${m}.`);
      }, list);
      const row = el('div', 'svbu-row');
      c.appendChild(row);
      addToggle(row, 'Впрыск', () => s().sprayActive, (on) => {
        s().sprayActive = on;
        notify(on ? 'Впрыск в КД включён.' : 'Впрыск в КД отключён.');
      }, { className: 'equip' }, list);
      addToggle(row, 'ИПУ КД (3 шт.)', () => s().ipuKdOpen, (on) => {
        s().ipuKdOpen = on;
        const btn = document.getElementById('btnIpuKD');
        if (btn) btn.dataset.manual = on ? '1' : '';
        notify(on ? 'ИПУ КД открыт вручную: сброс в барботер.' : 'ИПУ КД закрыт.', on ? 'warn' : 'info');
      }, { id: 'btnIpuKD', className: 'equip' }, list);
      c.appendChild(el('p', 'svbu-note', 'Макс. мощность ТЭН 2520 кВт ([Р9]). Порог ИПУ КД в модели 18,1 МПа (◇).'));
      return;
    }

    if (fpKey === 'sg') {
      const c = makeCard(parent, 'Парогенераторы ПГВ-1000МКП и ПЭН (LAB)');
      const r = el('div', 'svbu-reads');
      c.appendChild(r);
      addReadout(r, 'Давление пара P₂', () => ({
        text: `${fx(s().steamHeaderPressMPa, 2)} МПа`,
        state: stateFor(s().steamHeaderPressMPa, (v) => v > 7.3 || v < 6.0, (v) => v > 8.2 || v < 4.5)
      }), list);
      addReadout(r, 'T пара', () => `${fx(s().steamTempC, 1)} °C`, list);
      addSlider(c, {
        label: 'Производительность ПЭН (KKS LAB)',
        min: 0, max: 100, step: 1,
        read: () => s().feedwaterFlowPct,
        write: (v) => { s().feedwaterFlowPct = v; },
        format: (v) => `${Math.round(v)} %`,
        logMessage: (v) => `Производительность ПЭН: ${Math.round(v)} %.`
      }, list);
      const sgGrid = el('div', 'svbu-grid-2');
      c.appendChild(sgGrid);
      (s().loops || []).forEach((loop, idx) => {
        addBar(sgGrid, `ПГ-${idx + 1}`, () => ({
          text: `${fx(loop.sgLevelM, 2)} м`,
          pct: (loop.sgLevelM / SG_MAX_M) * 100,
          state: stateFor(loop.sgLevelM, (v) => v < 2.4 || v > 2.9, (v) => v <= 1.8 || v >= 3.0)
        }), [
          { pct: (1.8 / SG_MAX_M) * 100, limit: true, title: 'БЗОК −900 мм (1,80 м)' },
          { pct: (2.7 / SG_MAX_M) * 100, title: 'Номинал 2,70 ± 0,05 м' },
          { pct: (3.0 / SG_MAX_M) * 100, limit: true, title: 'БЗОК +300 мм (3,00 м)' }
        ], list);
      });
      c.appendChild(el('p', 'svbu-note', 'Закрытие БЗОК по уровню ПГ: −900 / +300 мм от 2,70 м ([ТЦ] с. 18).'));
      return;
    }

    if (fpKey === 'turbine') {
      const c = makeCard(parent, 'Турбина К-1200-6,8/50 (2ЦНД + ЦВД + 2ЦНД)');
      const r = el('div', 'svbu-reads');
      c.appendChild(r);
      addReadout(r, 'Мощность Nэ', () => `${Math.round(s().electricalPowerMW || 0)} МВт`, list);
      addReadout(r, 'Обороты ротора', () => `${Math.round(s().turbineRpm || 0)} об/мин`, list);
      addReadout(r, 'Частота сети ОРУ', () => (s().acPower === false ? { text: 'Обесточено', state: 'danger' } : `${fx(s().gridFreqHz ?? 50, 2)} Гц`), list);
      addSlider(c, {
        label: 'Открытие РК турбины',
        min: 0, max: 100, step: 1,
        read: () => s().turbineValvePct,
        write: (v) => { s().turbineValvePct = v; },
        format: (v) => `${Math.round(v)} %`,
        logMessage: (v) => `РК турбины: ${Math.round(v)} %.`
      }, list);
      addButton(c, 'Закрыть стопорные клапаны', () => {
        s().turbineValvePct = 0;
        notify('Стопорные клапаны турбины закрыты оператором.', 'warn');
      }, { className: 'alert' }, list);
      return;
    }

    if (fpKey === 'steamDump') {
      const c = makeCard(parent, 'Сброс свежего пара LBA (БРУ-К / БРУ-А / ИПУ ПГ)');
      const r = el('div', 'svbu-reads');
      c.appendChild(r);
      addReadout(r, 'Давление P₂', () => `${fx(s().steamHeaderPressMPa, 2)} МПа`, list);
      addReadout(r, 'ИПУ ПГ (8×1050 т/ч)', () => (s().ipuSg1Open || s().ipuSg2Open ? { text: 'ОТКРЫТЫ', state: 'danger' } : 'Закрыты'), list);
      const row = el('div', 'svbu-row');
      c.appendChild(row);
      addToggle(row, 'БРУ-К (8×510 т/ч)', () => s().bruKOpen, () => {
        s().bruKManual = !s().bruKManual;
        notify(s().bruKManual ? 'БРУ-К открыта вручную: сброс пара в конденсатор.' : 'Ручная команда БРУ-К снята.');
      }, { className: 'equip' }, list);
      addToggle(row, 'БРУ-А (4×1000 т/ч)', () => s().bruAOpen, () => {
        s().bruAManual = !s().bruAManual;
        notify(s().bruAManual ? 'БРУ-А открыта вручную: сброс пара в атмосферу.' : 'Ручная команда БРУ-А снята.', s().bruAManual ? 'warn' : 'info');
      }, { className: 'equip' }, list);
      c.appendChild(el('p', 'svbu-note', 'Уставки [ТЦ]: БРУ-К откр. 7,3 / закр. 6,8 / рег. 6,9 МПа; БРУ-А откр. 7,7 / закр. 6,95 / рег. 7,3 МПа; ИПУ ПГ 8,7 / 8,9 МПа.'));
      return;
    }

    if (fpKey === 'eccs') {
      const c = makeCard(parent, 'САОЗ: ВД (JND), НД (JNG-1), ГЕ-1 (JNG50…80)');
      const r = el('div', 'svbu-reads');
      c.appendChild(r);
      addReadout(r, 'Подача ВД (JND)', () => `${Math.round((s().hpFlowKgS || 0) * 3.6)} м³/ч`, list);
      addReadout(r, 'Подача НД (JNG-1)', () => `${Math.round((s().lpFlowKgS || 0) * 3.6)} м³/ч`, list);
      addReadout(r, 'Запас ГЕ-1 (4×60 м³)', () => `${fx(s().saozWaterPct, 0)} %`, list);
      addReadout(r, 'Давление в ГО', () => ({
        text: `${fx(s().containmentPressMPa || 0.1, 3)} МПа`,
        state: stateFor(s().containmentPressMPa || 0.1, (v) => v > 0.11, (v) => v > 0.13)
      }), list);
      addToggle(c, 'Насосы САОЗ ВД/НД', () => s().eccsPumpsRunning, () => {
        s().eccsManualStart = !s().eccsManualStart;
        notify(s().eccsManualStart ? 'Насосы САОЗ ВД/НД запущены вручную (подача при P₁ < 7,9 / < 2,45 МПа).' : 'Ручной пуск САОЗ снят.', 'warn');
      }, { className: 'equip' }, list);
      c.appendChild(el('p', 'svbu-note', 'Пороги подачи ([КН]/[Р2]): ВД < 7,9 МПа, ГЕ-1 < 5,9 МПа, НД < 2,45 МПа. Сигнал пуска в модели: P₁ < 13,7 МПа или Pго > 0,13 МПа (◇).'));
      return;
    }

    if (fpKey === 'boron') {
      const c = makeCard(parent, 'Аварийный ввод бора JDH и баки JNK');
      const r = el('div', 'svbu-reads');
      c.appendChild(r);
      addReadout(r, 'H₃BO₃ в 1К', () => `${fx(s().boronConc, 3)} г/кг`, list);
      addReadout(r, 'Концентрат JDH', () => '40 г/кг (2×150 м³)', list);
      addSegmented(c, [[1, 'Концентрат (−ρ)'], [0, 'Стоп'], [-1, 'Дистиллят (+ρ)']], () => s().boronMode, (m) => {
        s().boronMode = m;
        notify(m === 1 ? 'Ввод концентрата борной кислоты.' : (m === -1 ? 'Ввод дистиллята.' : 'Водообмен остановлен.'));
      }, list);
      c.appendChild(el('p', 'svbu-note', 'JDH: 4×50 %, 14,5 м³/ч, напор 2500 м; баки JNK10/40BB002 ([КН]).'));
      return;
    }

    if (fpKey === 'spot') {
      const c = makeCard(parent, 'СПОТ ПГ (JNB) и СПОТ ЗО (JMP)');
      const r = el('div', 'svbu-reads');
      c.appendChild(r);
      addReadout(r, 'Каналы СПОТ ПГ', () => '4×33,3 % · БАОТ 4×538 м³', list);
      addReadout(r, 'Отвод тепла (модель ◇)', () => (s().spotActive ? '~145 МВт' : 'Ожидание'), list);
      addToggle(c, 'СПОТ ПГ', () => s().spotActive, (on) => {
        s().spotActive = on;
        notify(on ? 'СПОТ ПГ подключена к парогенераторам.' : 'СПОТ ПГ отключена.');
      }, { className: 'equip' }, list);
      c.appendChild(el('p', 'svbu-note', '16 секций ТОАР на канал, автономность 24 ч; СПОТ ЗО: 16×75 м² ([КН]).'));
      return;
    }

    if (fpKey === 'ulr') {
      const c = makeCard(parent, 'Ловушка расплава УЛР (KKS JNB90)');
      const r = el('div', 'svbu-reads');
      c.appendChild(r);
      addReadout(r, 'Диаметр / запас', () => 'Ø 6,1 м · 24 ч', list);
      addReadout(r, 'Сигнал / расход', () => '400 °C → ~3 кг/с', list);
      addToggle(c, 'Охлаждение УЛР', () => s().ulrCoolingActive, (on) => {
        s().ulrCoolingActive = on;
        notify(on ? 'Подача воды на охлаждение УЛР включена.' : 'Охлаждение УЛР отключено.');
      }, { className: 'equip' }, list);
      return;
    }

    if (fpKey === 'generator') {
      const c = makeCard(parent, 'Турбогенератор ТЗВ-1200-2 и ОРУ');
      const r = el('div', 'svbu-reads');
      c.appendChild(r);
      addReadout(r, 'Выдача Nэ', () => `${Math.round(s().electricalPowerMW || 0)} МВт`, list);
      addReadout(r, 'Частота сети ОРУ', () => (s().acPower === false ? { text: 'Обесточено', state: 'danger' } : `${fx(s().gridFreqHz ?? 50, 2)} Гц`), list);
      addReadout(r, 'Выключатель ТГ', () => (s().generatorConnected ? { text: 'Включён (синхр.)', state: '' } : { text: 'Отключён', state: 'warn' }), list);
      return;
    }

    if (fpKey === 'condenser' || fpKey === 'condensate' || fpKey === 'deaerator' || fpKey === 'cooling3k') {
      const c = makeCard(parent, 'Тракт 2-го и 3-го контуров ([Р2], [ТЦ])');
      const r = el('div', 'svbu-reads');
      c.appendChild(r);
      addReadout(r, 'РК турбины / ПЭН', () => `${Math.round(s().turbineValvePct || 0)} % / ${Math.round(s().feedwaterFlowPct || 0)} %`, list);
      addReadout(r, 'Деаэратор LAA', () => '0,871 МПа · 6300 т/ч', list);
      addReadout(r, 'Пит. вода после ПВД', () => '225 ± 5 °C (LAD)', list);
      addReadout(r, 'Сеть с.н. (ОРУ/ДГ)', () => (s().acPower === false ? { text: 'Обесточено', state: 'danger' } : 'В работе'), list);
    }
  }

  function getZoneApi(zoneId) {
    if (zoneId === 'cross') return window.containmentView || null;
    if (zoneId === 'turbine') return turbineZone;
    if (zoneId === 'cooling') return coolingZone;
    return null;
  }

  function jumpToTarget(target) {
    if (!target) return;
    if (target.view) {
      window.activateViewMode?.(target.view, { updateHash: true, push: true });
      return;
    }
    if (target.sub) {
      window.setSystemsSubMode?.(target.sub);
      if (target.n != null) {
        const api = getZoneApi(target.sub);
        if (api && typeof api.select === 'function') api.select(target.n);
      }
    }
  }

  // ---------- Рендер вкладки ОДУ (выбранная позиция зоны или сводка поста) ----------
  function renderOdu() {
    if (!oduPaneEl) return;
    const sub = S().systemsSubMode || 'overview';
    const sel = ui.zoneSelections[sub];
    const key = sub !== 'overview' && sel && sel.n != null ? `${sub}:${sel.n}` : `${sub}:summary`;

    if (key === ui.lastOduKey && oduPaneEl.childElementCount > 0) {
      ui.oduUpdaters.forEach((fn) => fn());
      return;
    }
    ui.lastOduKey = key;
    ui.oduUpdaters = [];
    oduPaneEl.innerHTML = '';

    // 1. Внутри полноэкранной зоны (cross | turbine | cooling) — карточка выбранной позиции
    if (sub !== 'overview' && sel && sel.n != null && sel.card) {
      const cd = sel.card;
      const api = getZoneApi(sub);
      const head = el('div', 'svbu-odu-head');
      const left = el('div');
      left.appendChild(el('h3', 'svbu-odu-title', `${cd.n}. ${cd.name}`));
      left.appendChild(el('div', 'svbu-odu-sub', cd.code || cd.groupTitle || ZONE_TITLES[sub]));
      head.appendChild(left);

      const acts = el('div', 'svbu-odu-actions');
      const link = cd.crossLink || (sub === 'cross' ? CONTAINMENT_LINKS[cd.n] : null);
      if (link) {
        const lBtn = el('button', 'svbu-mini-link', link.label);
        lBtn.type = 'button';
        lBtn.addEventListener('click', () => {
          jumpToTarget(link);
          clickTone(630);
        });
        acts.appendChild(lBtn);
      }
      const backBtn = el('button', 'svbu-mini-link', '← Сводка зоны');
      backBtn.type = 'button';
      backBtn.addEventListener('click', () => api?.clear?.());
      acts.appendChild(backBtn);
      const showSchemeBtn = el('button', 'svbu-mini-link svbu-mobile-only-btn', '↗ На схеме');
      showSchemeBtn.type = 'button';
      showSchemeBtn.addEventListener('click', () => {
        setMobilePane('scheme');
        clickTone(620);
      });
      acts.appendChild(showSchemeBtn);
      head.appendChild(acts);
      oduPaneEl.appendChild(head);

      const fpKey = cd.faceplate || (sub === 'cross' ? CONTAINMENT_FACEPLATE_MAP[cd.n] : null);
      if (fpKey) appendFaceplateControls(oduPaneEl, fpKey, ui.oduUpdaters);

      if (cd.params && cd.params.length) {
        const pCard = makeCard(oduPaneEl, 'Параметры позиции');
        const r = el('div', 'svbu-reads');
        pCard.appendChild(r);
        cd.params.forEach(([pk, pv, pu]) => {
          const box = el('div', 'svbu-read');
          box.appendChild(el('span', 'svbu-read-k', pk));
          box.appendChild(el('b', 'svbu-read-v', pu ? `${pv} ${pu}` : String(pv)));
          r.appendChild(box);
        });
      }

      const descr = cd.purpose || cd.simple;
      if (descr) {
        const dCard = makeCard(oduPaneEl, 'Назначение');
        dCard.appendChild(el('p', 'svbu-note', descr));
      }

      const cCard = makeCard(oduPaneEl, 'Технологические связи');
      if (cd.hasConnections) {
        const traceBtn = el('button', 'svbu-mini-link' + (cd.traceMode ? ' on' : ''), '⮀ Трассировка связей');
        traceBtn.type = 'button';
        traceBtn.addEventListener('click', () => api?.toggleTrace?.());
        cCard.appendChild(traceBtn);
        const ul = el('ul', 'svbu-conn-list');
        (cd.conn.inp || []).forEach((t) => ul.appendChild(el('li', '', `Вход: ${t}`)));
        (cd.conn.out || []).forEach((t) => ul.appendChild(el('li', '', `Выход: ${t}`)));
        (cd.conn.both || []).forEach((t) => ul.appendChild(el('li', '', `Связь: ${t}`)));
        cCard.appendChild(ul);
      } else {
        cCard.appendChild(el('p', 'svbu-note', 'Пассивный конструктив без трубопроводных связей.'));
      }
      ui.oduUpdaters.forEach((fn) => fn());
      return;
    }

    // 2. Сводка поста ОДУ (зависит от активного экрана или общий обзор)
    const head = el('div', 'svbu-odu-head');
    const left = el('div');
    left.appendChild(el('h3', 'svbu-odu-title', ZONE_TITLES[sub] || 'Оперативное управление БЩУ В-491'));
    left.appendChild(el('div', 'svbu-odu-sub', sub === 'overview'
      ? 'Посты ВИУР + ВИУТ · клик по цеху на схеме открывает его детальную страницу'
      : 'Нажмите на позицию схемы для параметров, трассировки и ОДУ'));
    head.appendChild(left);
    oduPaneEl.appendChild(head);

    if (sub === 'turbine') {
      appendFaceplateControls(oduPaneEl, 'turbine', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'steamDump', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'sg', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'generator', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'condenser', ui.oduUpdaters);
    } else if (sub === 'cooling') {
      appendFaceplateControls(oduPaneEl, 'cooling3k', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'eccs', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'generator', ui.oduUpdaters);
    } else {
      appendFaceplateControls(oduPaneEl, 'reactor', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'pressurizer', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'rcp', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'turbine', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'steamDump', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'sg', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'eccs', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'spot', ui.oduUpdaters);
      appendFaceplateControls(oduPaneEl, 'ulr', ui.oduUpdaters);
    }
    ui.oduUpdaters.forEach((fn) => fn());
  }

  function clearNodeSelection() {
    Object.values(ui.zoneSelections).forEach((z) => { z.n = null; z.card = null; });
    window.containmentView?.clear?.();
    turbineZone?.clear?.();
    coolingZone?.clear?.();
    renderOdu();
    renderRegistry();
  }

  // ---------- Вкладка Табло (18 плиток) ----------
  function buildAlarmsPane() {
    alarmsPaneEl.innerHTML = '';
    const leg = el('div', 'svbu-alarm-legend');
    leg.innerHTML = '<span><i class="is-norm"></i>норма</span><span><i class="is-warn"></i>предупр.</span><span><i class="is-danger"></i>авария</span>';
    alarmsPaneEl.appendChild(leg);

    const grid = el('div', 'svbu-annunciator');
    alarmsPaneEl.appendChild(grid);
    ui.alarmUpdaters = [];

    ALARMS.forEach((al) => {
      const tile = el('button', 'svbu-alarm-tile', al.label);
      tile.type = 'button';
      tile.title = 'Открыть цех и выделить узел в ОДУ';
      tile.addEventListener('click', () => {
        jumpToTarget(al.target);
        setDockTab('odu');
        clickTone(630);
      });
      grid.appendChild(tile);
      ui.alarmUpdaters.push(() => {
        const st = al.check(S());
        tile.dataset.state = st;
      });
    });
  }

  // ---------- Вкладка Тренды и Журнал ----------
  function buildTrendsPane() {
    trendsPaneEl.innerHTML = '';
    const chartsWrap = el('div', 'svbu-charts');
    [
      ['chartPower', 'Реактор'],
      ['chartNeutronics', 'Турбина и сеть'],
      ['chartPressure', 'Давление и запас до кипения']
    ].forEach(([id, title]) => {
      const box = el('div', 'svbu-chart');
      box.appendChild(el('span', 'svbu-chart-title', title));
      const canvas = document.createElement('canvas');
      canvas.id = id;
      box.appendChild(canvas);
      chartsWrap.appendChild(box);
    });
    trendsPaneEl.appendChild(chartsWrap);

    // Перемещаем уже существующий в DOM #eventLog без потери ссылки main.js
    const logCard = el('div', 'svbu-log-card');
    const logHead = el('div', 'svbu-log-head');
    logHead.appendChild(el('span', 'svbu-card-title', 'Оперативный журнал БЩУ'));
    const clearBtn = el('button', 'svbu-mini-link', 'Очистить');
    clearBtn.type = 'button';
    clearBtn.addEventListener('click', () => {
      if (eventLogEl) eventLogEl.innerHTML = '';
      notify('Оперативный журнал БЩУ очищен оператором.', 'info');
    });
    logHead.appendChild(clearBtn);
    logCard.appendChild(logHead);
    if (eventLogEl) logCard.appendChild(eventLogEl);
    trendsPaneEl.appendChild(logCard);

    // Отдельный служебный блок учебных вводных (не штатный орган БЩУ)
    const faultCard = el('div', 'svbu-fault-card');
    faultCard.appendChild(el('span', 'svbu-card-title', 'Учебные вводные (вне штатного БЩУ)'));
    const row = el('div', 'svbu-row');
    faultCard.appendChild(row);
    addToggle(row, 'Течь Ду 100 (◇)', () => S().primaryLeakActive, (on) => {
      if (on) {
        if (typeof startLoca === 'function' && typeof NUCLEAR_CONSTANTS !== 'undefined') {
          startLoca(NUCLEAR_CONSTANTS.LOCA.BREAK_D_DEFAULT_M);
        }
      } else {
        S().primaryLeakActive = false;
        notify('Течь 1-го контура изолирована.', 'ok');
      }
    }, { className: 'alert' }, ui.topUpdaters);
    addButton(row, 'Номинал 100 %', () => {
      if (typeof window.applyScenario === 'function') window.applyScenario('nominal');
    }, {}, ui.topUpdaters);
    trendsPaneEl.appendChild(faultCard);
  }

  // ---------- Вкладка Реестр (свой для каждой из 3 зон + сквозной поиск на Overview) ----------
  function renderOverviewRegistry() {
    if (!overviewRegMountEl) return;
    overviewRegMountEl.innerHTML = '';

    const zonesBox = el('div', 'svbu-ov-reg-zones');
    [
      ['cross', '1. Реакторное отделение (ГО)', '30 позиций · рис. 2.33 [КН]'],
      ['turbine', '2. Машинный зал (2-й контур)', '18 позиций · К-1200, ПЭН, ПВД'],
      ['cooling', '3. Градирня и 3-й контур', '11 позиций · PAB и брызг. бассейн']
    ].forEach(([id, title, sub]) => {
      const b = el('button', 'svbu-reg-row');
      b.type = 'button';
      const copy = el('span');
      copy.appendChild(el('b', '', title));
      copy.appendChild(el('small', '', sub));
      b.appendChild(copy);
      b.appendChild(el('span', 'svbu-reg-arrow', '→'));
      b.addEventListener('click', () => {
        window.setSystemsSubMode?.(id);
        clickTone(620);
      });
      zonesBox.appendChild(b);
    });
    overviewRegMountEl.appendChild(zonesBox);

    const search = el('input', 'ctn-search');
    search.type = 'search';
    search.placeholder = 'Сквозной поиск по всем 59 позициям (ГО, 2К, 3К)';
    search.value = ui.registryQuery;
    search.setAttribute('aria-label', 'Поиск оборудования по энергоблоку');
    search.addEventListener('input', () => {
      ui.registryQuery = search.value;
      fillRows();
    });
    overviewRegMountEl.appendChild(search);

    const listWrap = el('div', 'svbu-registry-list');
    overviewRegMountEl.appendChild(listWrap);

    function collectAllItems() {
      const out = [];
      if (window.containmentView?.items) {
        window.containmentView.items.forEach((it) => out.push({ sub: 'cross', tag: 'ГО', it }));
      }
      if (turbineZone?.items) {
        turbineZone.items.forEach((it) => out.push({ sub: 'turbine', tag: '2К', it }));
      }
      if (coolingZone?.items) {
        coolingZone.items.forEach((it) => out.push({ sub: 'cooling', tag: '3К', it }));
      }
      return out;
    }

    function fillRows() {
      const q = (ui.registryQuery || '').trim().toLowerCase();
      listWrap.innerHTML = '';
      const all = collectAllItems();
      const filtered = all.filter(({ it }) => !q || String(it.n) === q || it.name.toLowerCase().includes(q) || (it.code || '').toLowerCase().includes(q));
      if (!filtered.length) {
        listWrap.appendChild(el('div', 'ctn-empty', 'Ничего не найдено'));
        return;
      }
      filtered.forEach(({ sub, tag, it }) => {
        const st = typeof it.state === 'function' ? it.state() : { level: 'ok' };
        const btn = el('button', 'svbu-reg-row');
        btn.type = 'button';
        const copy = el('span');
        copy.appendChild(el('b', '', `${tag} · №${it.n}. ${it.name}`));
        copy.appendChild(el('small', '', it.code || ''));
        btn.appendChild(copy);
        const dot = el('span', 'ctn-dot');
        dot.dataset.state = st.level || 'ok';
        btn.appendChild(dot);
        btn.addEventListener('click', () => {
          jumpToTarget({ sub, n: it.n });
          clickTone(630);
        });
        listWrap.appendChild(btn);
      });
    }
    fillRows();
  }

  function renderRegistry() {
    if (!registryPaneEl) return;
    mountZonePanels();
    const sub = S().systemsSubMode || 'overview';
    if (crossRegMountEl) crossRegMountEl.hidden = sub !== 'cross';
    if (turbineRegMountEl) turbineRegMountEl.hidden = sub !== 'turbine';
    if (coolingRegMountEl) coolingRegMountEl.hidden = sub !== 'cooling';
    if (overviewRegMountEl) overviewRegMountEl.hidden = sub !== 'overview';
    if (sub === 'overview') renderOverviewRegistry();
  }

  function setMobilePane(pane) {
    const allowed = ['scheme', 'odu', 'alarms', 'trends', 'registry'];
    const next = allowed.includes(pane) ? pane : 'scheme';
    ui.mobilePane = next;
    if (shellEl) shellEl.dataset.mobilePane = next;
    Object.entries(mobileTabBtns).forEach(([k, b]) => {
      if (!b) return;
      const isActive = k === next;
      b.classList.toggle('active', isActive);
      b.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    if (next !== 'scheme') {
      setDockTab(next, { syncMobile: false });
    } else {
      requestAnimationFrame(() => fitOverviewCanvas());
    }
  }

  function setDockTab(tab, opts = {}) {
    ui.dockTab = tab;
    Object.entries(dockTabBtns).forEach(([k, b]) => {
      if (b) b.classList.toggle('active', k === tab);
    });
    if (oduPaneEl) oduPaneEl.classList.toggle('is-active', tab === 'odu');
    if (alarmsPaneEl) alarmsPaneEl.classList.toggle('is-active', tab === 'alarms');
    if (trendsPaneEl) trendsPaneEl.classList.toggle('is-active', tab === 'trends');
    if (registryPaneEl) registryPaneEl.classList.toggle('is-active', tab === 'registry');
    if (tab === 'trends' && typeof window.sampleCharts === 'function') {
      requestAnimationFrame(() => window.sampleCharts(performance.now(), true));
    }
    if (tab === 'registry') renderRegistry();
    if (opts.syncMobile !== false && isMobileSvbu()) {
      setMobilePane(tab);
    }
  }

  function buildMobileTabs() {
    if (mobileTabsEl) mobileTabsEl.remove();
    mobileTabsEl = el('div', 'svbu-mobile-tabs');
    mobileTabsEl.setAttribute('role', 'tablist');
    mobileTabsEl.setAttribute('aria-label', 'Разделы пульта БЩУ');
    mobileTabBtns = {};
    [
      ['scheme', 'Схема', false],
      ['odu', 'ОДУ', false],
      ['alarms', 'Табло', true],
      ['trends', 'Тренды', false],
      ['registry', 'Реестр', false]
    ].forEach(([id, label, withBadge]) => {
      const b = el('button', 'svbu-mobile-tab' + (id === ui.mobilePane ? ' active' : ''), label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', id === ui.mobilePane ? 'true' : 'false');
      if (withBadge) {
        mobileTabBadgeEl = el('span', 'svbu-tab-badge');
        mobileTabBadgeEl.hidden = true;
        b.appendChild(mobileTabBadgeEl);
      }
      b.addEventListener('click', () => {
        setMobilePane(id);
        clickTone(610);
      });
      mobileTabsEl.appendChild(b);
      mobileTabBtns[id] = b;
    });
    if (topStripEl && topStripEl.parentElement) {
      topStripEl.insertAdjacentElement('afterend', mobileTabsEl);
    }
    if (shellEl) shellEl.dataset.mobilePane = ui.mobilePane;
  }

  // ---------- Верхняя полоса СВБУ (без подвкладок: кнопка «← В обзор» + локация) ----------
  function buildTopStrip() {
    topStripEl.innerHTML = '';
    ui.topUpdaters = [];

    const nav = el('div', 'svbu-nav');
    const backPill = el('button', 'svbu-back-pill', '← В обзор');
    backPill.type = 'button';
    backPill.id = 'btnSvbuBackOverview';
    backPill.hidden = true;
    backPill.addEventListener('click', () => {
      if (typeof window.setSystemsSubMode === 'function') window.setSystemsSubMode('overview');
    });
    const locBadge = el('span', 'svbu-loc-badge', ZONE_TITLES.overview);
    locBadge.id = 'svbuLocationBadge';
    nav.append(backPill, locBadge);
    topStripEl.appendChild(nav);

    // 6 ключевых KPI
    const kpis = el('div', 'svbu-kpis');
    const addKpi = (k, title, read) => {
      const box = el('div', 'svbu-kpi');
      box.title = title;
      box.appendChild(el('span', 'svbu-kpi-k', k));
      const v = el('span', 'svbu-kpi-v');
      box.appendChild(v);
      kpis.appendChild(box);
      ui.topUpdaters.push(() => {
        const res = read();
        if (v.textContent !== res.text) v.textContent = res.text;
        box.dataset.state = res.state || '';
      });
    };
    addKpi('Nт', 'Тепловая мощность (номинал 3200 МВт)', () => ({
      text: `${fx((S().thermalPowerMW || 0) / NOMINAL_POWER_MW * 100, 1)}%`,
      state: stateFor(S().thermalPowerMW, (v) => v > 3264, (v) => v > 3360)
    }));
    addKpi('Nэ', 'Электрическая мощность ТЗВ-1200-2', () => ({
      text: `${Math.round(S().electricalPowerMW || 0)} МВт`
    }));
    addKpi('P₁', 'Давление 1-го контура', () => ({
      text: `${fx(S().primaryPressureMPa, 2)}`,
      state: stateFor(S().primaryPressureMPa, (v) => v > 16.8 || v < 15.4, (v) => v > 17.6 || v < 14.0)
    }));
    addKpi('ΔTн', 'Запас до кипения на выходе', () => ({
      text: `${fx(S().subcoolingMarginC, 1)}°`,
      state: stateFor(S().subcoolingMarginC, (v) => v < 12, (v) => v < 7)
    }));
    addKpi('P₂', 'Давление пара ГПК', () => ({
      text: `${fx(S().steamHeaderPressMPa, 2)}`,
      state: stateFor(S().steamHeaderPressMPa, (v) => v > 7.3 || v < 6.0, (v) => v > 8.2 || v < 4.5)
    }));
    addKpi('ρ', 'Суммарная реактивность, pcm', () => {
      const r = S().rhoTotal || 0;
      return { text: `${r >= 0 ? '+' : ''}${fx(r, 1)}` };
    });
    topStripEl.appendChild(kpis);

    // Вид: потоки и масштаб схемы
    const vCtrl = el('div', 'svbu-view-ctrls');
    const pBtn = el('button', 'svbu-ctrl-btn active', 'Потоки');
    pBtn.type = 'button';
    pBtn.id = 'btnSvbuParticles';
    pBtn.addEventListener('click', () => {
      S().showParticles = !S().showParticles;
      pBtn.classList.toggle('active', Boolean(S().showParticles));
      const orig = document.getElementById('btnToggleParticles');
      if (orig) orig.classList.toggle('active', Boolean(S().showParticles));
      refresh(true);
    });
    const zOut = el('button', 'svbu-ctrl-btn', '−');
    zOut.type = 'button';
    zOut.id = 'btnSvbuZoomOut';
    zOut.addEventListener('click', () => document.getElementById('btnZoomOut')?.click());
    const zVal = el('span', 'svbu-zoom-readout', '100%');
    zVal.id = 'svbuHudZoom';
    const zIn = el('button', 'svbu-ctrl-btn', '+');
    zIn.type = 'button';
    zIn.id = 'btnSvbuZoomIn';
    zIn.addEventListener('click', () => document.getElementById('btnZoomIn')?.click());
    const zRst = el('button', 'svbu-ctrl-btn', 'Сброс');
    zRst.type = 'button';
    zRst.id = 'btnSvbuResetView';
    zRst.addEventListener('click', () => document.getElementById('btnResetView')?.click());
    vCtrl.append(pBtn, zOut, zVal, zIn, zRst);
    topStripEl.appendChild(vCtrl);

    // Постоянный баннер сигнализации
    alarmBannerEl = el('button', 'svbu-alarm-banner');
    alarmBannerEl.type = 'button';
    alarmBannerEl.id = 'svbuAlarmBanner';
    alarmBannerEl.title = 'Открыть табло технологической сигнализации';
    alarmBannerEl.appendChild(el('span', 'svbu-alarm-dot'));
    alarmBannerTextEl = el('span', 'svbu-alarm-text', 'Сигнализация: НОРМА');
    alarmBannerEl.appendChild(alarmBannerTextEl);
    alarmBannerEl.addEventListener('click', () => {
      setDockTab('alarms');
      clickTone(640);
    });
    topStripEl.appendChild(alarmBannerEl);

    // Двухшаговый ключ АЗ-1
    const azCluster = el('div', 'svbu-az-cluster');
    const coverBtn = el('button', 'svbu-az-cover', 'Крышка');
    coverBtn.type = 'button';
    coverBtn.title = 'Откинуть защитную крышку ключа АЗ-1';
    coverBtn.addEventListener('click', () => {
      S().az1CoverOpen = !S().az1CoverOpen;
      clickTone(580);
      refresh(true);
    });
    const azBtn = el('button', 'svbu-az-btn', 'АЗ-1');
    azBtn.type = 'button';
    azBtn.id = 'btnSvbuAZ1';
    azBtn.disabled = true;
    azBtn.addEventListener('click', () => {
      if (!S().az1CoverOpen || S().az1Tripped) return;
      if (typeof triggerAZ1 === 'function') triggerAZ1('Ручное срабатывание оператором');
      S().az1CoverOpen = false;
      refresh(true);
    });
    const recBtn = el('button', 'svbu-az-recover', 'Восст. АЗ-1');
    recBtn.type = 'button';
    recBtn.hidden = true;
    recBtn.title = 'Открыть пошаговую процедуру восстановления после АЗ-1 (НП-082-07)';
    recBtn.addEventListener('click', () => {
      setDockTab('odu');
      if (typeof window.setSystemsSubMode === 'function' && (S().systemsSubMode || 'overview') !== 'overview') {
        window.setSystemsSubMode('cross');
        window.containmentView?.select?.(1);
      } else {
        ui.lastOduKey = '';
        renderOdu();
      }
      requestAnimationFrame(() => {
        const card = oduPaneEl?.querySelector('.svbu-recovery-card');
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      refresh(true);
    });
    azCluster.append(coverBtn, azBtn, recBtn);
    topStripEl.appendChild(azCluster);

    ui.topUpdaters.push(() => {
      const sub = S().systemsSubMode || 'overview';
      backPill.hidden = (sub === 'overview');
      const nextLoc = ZONE_TITLES[sub] || ZONE_TITLES.overview;
      if (locBadge.textContent !== nextLoc) locBadge.textContent = nextLoc;
      pBtn.classList.toggle('active', S().showParticles !== false);
      coverBtn.classList.toggle('is-open', Boolean(S().az1CoverOpen));
      coverBtn.textContent = S().az1CoverOpen ? 'Закр. крышку' : 'Крышка';
      azBtn.disabled = !S().az1CoverOpen || Boolean(S().az1Tripped);
      recBtn.hidden = !S().az1Tripped;
      const cam = window.canvasCam;
      if (cam) zVal.textContent = `${Math.round(cam.zoom * 100)}%`;
    });
  }

  // ---------- Вписывание 2480×1580 полотна Overview в центр ----------
  function fitOverviewCanvas() {
    if (!mimicHostEl || !overviewCanvasEl || !window.SvbuMimics) return;
    const rect = mimicHostEl.getBoundingClientRect();
    let mobileZonesH = 0;
    if (ovMobileZonesEl && window.getComputedStyle(ovMobileZonesEl).display !== 'none') {
      mobileZonesH = ovMobileZonesEl.offsetHeight || 0;
    }
    const availW = Math.max(200, rect.width - 12);
    const availH = Math.max(120, rect.height - mobileZonesH - 12);
    const ratio = window.SvbuMimics.OVERVIEW_W / window.SvbuMimics.OVERVIEW_H;
    let w = availW;
    let h = w / ratio;
    if (h > availH) {
      h = availH;
      w = h * ratio;
    }
    overviewCanvasEl.style.width = `${Math.round(w)}px`;
    overviewCanvasEl.style.height = `${Math.round(h)}px`;
  }

  function buildMimicFrames() {
    // Не затираем #containmentView, который мог уже смонтироваться в mimicHostEl
    ['svbuOverviewStage', 'turbineZoneView', 'coolingZoneView', 'svbuTooltip'].forEach((id) => {
      document.getElementById(id)?.remove();
    });

    overviewStageEl = el('div', 'svbu-ov-stage');
    overviewStageEl.id = 'svbuOverviewStage';
    overviewCanvasEl = el('div', 'svbu-ov-canvas');
    overviewCanvasEl.id = 'svbuOverviewCanvas';
    overviewCanvasEl.innerHTML = window.SvbuMimics.buildOverviewConnectorSvg();
    ovConnectorSvgEl = overviewCanvasEl.querySelector('#ovConnectorSvg');

    const { OVERVIEW_W, OVERVIEW_H, OVERVIEW_ZONES } = window.SvbuMimics;
    const slotIds = { cross: 'ovSlotCross', turbine: 'ovSlotTurbine', cooling: 'ovSlotCooling' };

    OVERVIEW_ZONES.forEach((z) => {
      const styleRect = `left:${(z.box.x / OVERVIEW_W * 100).toFixed(4)}%;top:${(z.box.y / OVERVIEW_H * 100).toFixed(4)}%;width:${(z.box.w / OVERVIEW_W * 100).toFixed(4)}%;height:${(z.box.h / OVERVIEW_H * 100).toFixed(4)}%;`;

      const slot = el('div', 'svbu-ov-slot');
      slot.id = slotIds[z.id];
      slot.setAttribute('style', styleRect);
      overviewCanvasEl.appendChild(slot);

      const btn = el('button', 'svbu-ov-zone-btn');
      btn.type = 'button';
      btn.dataset.zone = z.id;
      btn.setAttribute('style', styleRect);
      btn.setAttribute('aria-label', z.badge);
      btn.appendChild(el('span', 'svbu-ov-zone-pill', `${z.badge} →`));
      btn.addEventListener('click', () => {
        const cam = window.canvasCam;
        if (cam && cam.movedDuringDrag) return;
        window.setSystemsSubMode?.(z.id);
        clickTone(640);
      });
      btn.addEventListener('mousemove', (e) => {
        if (!tooltipEl || !mimicHostEl) return;
        if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;
        const r = mimicHostEl.getBoundingClientRect();
        tooltipEl.innerHTML = '';
        tooltipEl.appendChild(el('b', '', z.badge));
        tooltipEl.appendChild(el('span', '', z.hint));
        tooltipEl.style.display = 'block';
        let tx = e.clientX - r.left + 14;
        let ty = e.clientY - r.top + 14;
        if (tx + 265 > r.width) tx = Math.max(8, e.clientX - r.left - 270);
        if (ty + 70 > r.height) ty = Math.max(8, e.clientY - r.top - 72);
        tooltipEl.style.left = `${tx}px`;
        tooltipEl.style.top = `${ty}px`;
      });
      btn.addEventListener('mouseleave', () => {
        if (tooltipEl) tooltipEl.style.display = 'none';
      });
      overviewCanvasEl.appendChild(btn);
    });

    ovSlotCrossEl = overviewCanvasEl.querySelector('#ovSlotCross');
    ovSlotTurbineEl = overviewCanvasEl.querySelector('#ovSlotTurbine');
    ovSlotCoolingEl = overviewCanvasEl.querySelector('#ovSlotCooling');
    overviewStageEl.appendChild(overviewCanvasEl);

    // Мобильный быстрый вход в 3 цеха под схемой Overview (скрыт на десктопе)
    ovMobileZonesEl = el('div', 'svbu-ov-mobile-zones');
    [
      ['cross', '1 · Реакторное отделение (ГО) · 30 поз.'],
      ['turbine', '2 · Машинный зал (2-й контур) · 18 поз.'],
      ['cooling', '3 · Градирня и 3-й контур · 11 поз.']
    ].forEach(([zoneId, label]) => {
      const zBtn = el('button', 'svbu-ov-mobile-btn');
      zBtn.type = 'button';
      zBtn.appendChild(el('span', '', label));
      zBtn.appendChild(el('span', '', '→'));
      zBtn.addEventListener('click', () => {
        window.setSystemsSubMode?.(zoneId);
        setMobilePane('scheme');
        clickTone(640);
      });
      ovMobileZonesEl.appendChild(zBtn);
    });
    overviewStageEl.appendChild(ovMobileZonesEl);

    mimicHostEl.appendChild(overviewStageEl);

    turbineZone = window.SvbuMimics.createTurbineZone();
    coolingZone = window.SvbuMimics.createCoolingZone();
    mimicHostEl.appendChild(turbineZone.root);
    mimicHostEl.appendChild(coolingZone.root);

    tooltipEl = el('div', 'svbu-tooltip');
    tooltipEl.id = 'svbuTooltip';
    mimicHostEl.appendChild(tooltipEl);

    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => fitOverviewCanvas());
      ro.observe(mimicHostEl);
    }
    window.addEventListener('resize', fitOverviewCanvas);
    fitOverviewCanvas();
  }

  function syncZoneMounts(sub) {
    const isOv = sub === 'overview';
    if (overviewStageEl) overviewStageEl.classList.toggle('is-active', isOv);

    if (isOv) {
      if (turbineZone) turbineZone.setVisible(false);
      if (coolingZone) coolingZone.setVisible(false);

      const ctnSvg = window.containmentView?.svg;
      if (ctnSvg && ovSlotCrossEl && ctnSvg.parentElement !== ovSlotCrossEl) {
        ovSlotCrossEl.appendChild(ctnSvg);
      }
      window.containmentView?.setOverviewMode?.(true);

      if (turbineZone?.svg && ovSlotTurbineEl && turbineZone.svg.parentElement !== ovSlotTurbineEl) {
        ovSlotTurbineEl.appendChild(turbineZone.svg);
      }
      turbineZone?.setOverviewMode(true);

      if (coolingZone?.svg && ovSlotCoolingEl && coolingZone.svg.parentElement !== ovSlotCoolingEl) {
        ovSlotCoolingEl.appendChild(coolingZone.svg);
      }
      coolingZone?.setOverviewMode(true);
      fitOverviewCanvas();
    } else {
      window.containmentView?.restoreSvg?.();
      turbineZone?.restoreSvg();
      coolingZone?.restoreSvg();
      if (turbineZone) turbineZone.setVisible(sub === 'turbine');
      if (coolingZone) coolingZone.setVisible(sub === 'cooling');
    }
    ui.mountedSub = sub;
  }

  // ---------- Пан и зум поверх overview / зон (мышь + тач-жесты) ----------
  function bindMimicPanZoom() {
    const uiSkipSel = '.ctn-status, .ctn-corner, .ctn-flyout, .ctn-close, .ctn-st-btn, .ctn-selchip-reset, .svbu-ov-mobile-zones';

    // На мобильном кнопка «Параметры и связи» в нижней строке открывает вкладку ОДУ стойки
    mimicHostEl.addEventListener('click', (e) => {
      const moreBtn = e.target.closest('.ctn-st-more');
      if (!moreBtn || !isMobileSvbu()) return;
      e.preventDefault();
      e.stopPropagation();
      setMobilePane('odu');
      clickTone(620);
    }, true);

    mimicHostEl.addEventListener('mousedown', (e) => {
      if (e.target.closest(uiSkipSel)) return;
      const cam = window.canvasCam;
      if (!cam) return;
      cam.dragging = true;
      cam.movedDuringDrag = false;
      cam.startX = e.clientX - cam.x;
      cam.startY = e.clientY - cam.y;
      mimicHostEl.classList.add('is-dragging');
    });
    window.addEventListener('mouseup', () => {
      const cam = window.canvasCam;
      if (cam) cam.dragging = false;
      if (mimicHostEl) mimicHostEl.classList.remove('is-dragging');
    });
    mimicHostEl.addEventListener('mousemove', (e) => {
      const cam = window.canvasCam;
      if (!cam || !cam.dragging) return;
      const nx = e.clientX - cam.startX;
      const ny = e.clientY - cam.startY;
      if (Math.hypot(nx - cam.x, ny - cam.y) > 4) cam.movedDuringDrag = true;
      cam.x = nx;
      cam.y = ny;
      applyFrameTransform();
    });
    mimicHostEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      const cam = window.canvasCam;
      if (!cam || typeof window.zoomCanvasAtClientPoint !== 'function') return;
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      window.zoomCanvasAtClientPoint(cam.zoom * factor, e.clientX, e.clientY);
      applyFrameTransform();
    }, { passive: false });

    // Тач-жесты: 1 палец — панорама (не блокируя тап по узлам), 2 пальца — pinch-zoom, двойной тап — 1x ↔ 1.9x
    const touchState = {
      active: false,
      mode: null,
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

    mimicHostEl.addEventListener('touchstart', (e) => {
      if (e.target.closest(uiSkipSel)) return;
      const cam = window.canvasCam;
      if (!cam) return;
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

    mimicHostEl.addEventListener('touchmove', (e) => {
      if (!touchState.active) return;
      const cam = window.canvasCam;
      if (!cam) return;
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
          applyFrameTransform();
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
        cam.x += mid.x - touchState.pinchMidX;
        cam.y += mid.y - touchState.pinchMidY;
        const factor = dist / touchState.pinchDist;
        if (typeof window.zoomCanvasAtClientPoint === 'function') {
          window.zoomCanvasAtClientPoint(touchState.pinchZoom * factor, mid.x, mid.y);
        }
        applyFrameTransform();
        touchState.pinchDist = dist;
        touchState.pinchZoom = cam.zoom;
        touchState.pinchMidX = mid.x;
        touchState.pinchMidY = mid.y;
      }
    }, { passive: false });

    mimicHostEl.addEventListener('touchend', (e) => {
      if (!touchState.active) return;
      const cam = window.canvasCam;
      if (e.touches.length === 1 && cam) {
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
        if (!wasMoved && cam && e.changedTouches && e.changedTouches.length === 1) {
          const sub = S().systemsSubMode || 'overview';
          const t = e.changedTouches[0];
          const now = Date.now();
          const dtTap = now - touchState.lastTapTime;
          const dTap = Math.hypot(t.clientX - touchState.lastTapX, t.clientY - touchState.lastTapY);
          if (sub !== 'overview' && dtTap > 40 && dtTap < 300 && dTap < 28) {
            if (cam.zoom > 1.25) {
              cam.x = 0;
              cam.y = 0;
              cam.zoom = 1.0;
              const hud = document.getElementById('hudZoom');
              const svbuHud = document.getElementById('svbuHudZoom');
              if (hud) hud.textContent = '100%';
              if (svbuHud) svbuHud.textContent = '100%';
            } else if (typeof window.zoomCanvasAtClientPoint === 'function') {
              window.zoomCanvasAtClientPoint(1.9, t.clientX, t.clientY);
            }
            applyFrameTransform();
            touchState.lastTapTime = 0;
          } else {
            touchState.lastTapTime = now;
            touchState.lastTapX = t.clientX;
            touchState.lastTapY = t.clientY;
          }
        }
        setTimeout(() => { if (cam) cam.movedDuringDrag = false; }, 60);
      }
    });

    mimicHostEl.addEventListener('touchcancel', () => {
      touchState.active = false;
      touchState.mode = null;
      const cam = window.canvasCam;
      if (cam) cam.movedDuringDrag = false;
    });

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (S().viewMode !== 'systems') return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (document.querySelector('dialog[open], .theory-drawer.open')) return;
      const sub = S().systemsSubMode || 'overview';
      if (sub === 'overview') return;
      const sel = ui.zoneSelections[sub];
      if (sel && sel.n != null) {
        getZoneApi(sub)?.clear?.();
      } else {
        window.setSystemsSubMode?.('overview');
      }
    });
  }

  function applyFrameTransform() {
    const cam = window.canvasCam;
    if (!cam || !mimicHostEl) return;
    const sub = S().systemsSubMode || 'overview';
    if (sub === 'cross') return; // containment_view.js применяет cam к своему svg сам
    if (sub === 'turbine' && turbineZone) { turbineZone.applyCam(cam); return; }
    if (sub === 'cooling' && coolingZone) { coolingZone.applyCam(cam); return; }
    if (sub === 'overview' && overviewCanvasEl) {
      overviewCanvasEl.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.zoom})`;
    }
  }

  // ---------- Построение правой стойки ----------
  function buildDock() {
    eventLogEl = document.getElementById('eventLog');
    if (eventLogEl && eventLogEl.parentElement) eventLogEl.parentElement.removeChild(eventLogEl);

    dockEl.innerHTML = '';
    const tabs = el('div', 'svbu-dock-tabs');
    tabs.setAttribute('role', 'tablist');

    const mkTab = (id, label, withBadge) => {
      const b = el('button', 'svbu-dock-tab' + (id === 'odu' ? ' active' : ''), label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      if (withBadge) {
        tabBadgeEl = el('span', 'svbu-tab-badge');
        tabBadgeEl.hidden = true;
        b.appendChild(tabBadgeEl);
      }
      b.addEventListener('click', () => {
        setDockTab(id);
        clickTone(610);
      });
      tabs.appendChild(b);
      dockTabBtns[id] = b;
    };
    mkTab('odu', 'ОДУ', false);
    mkTab('alarms', 'Табло', true);
    mkTab('trends', 'Тренды', false);
    mkTab('registry', 'Реестр', false);
    dockEl.appendChild(tabs);

    const body = el('div', 'svbu-dock-body');
    oduPaneEl = el('div', 'svbu-dock-pane is-active');
    alarmsPaneEl = el('div', 'svbu-dock-pane');
    trendsPaneEl = el('div', 'svbu-dock-pane');
    registryPaneEl = el('div', 'svbu-dock-pane svbu-dock-pane--flush');

    const regSlot = el('div', 'svbu-registry-slot');
    overviewRegMountEl = el('div', 'svbu-registry-slot');
    crossRegMountEl = el('div', 'svbu-registry-slot');
    turbineRegMountEl = el('div', 'svbu-registry-slot');
    coolingRegMountEl = el('div', 'svbu-registry-slot');
    crossRegMountEl.hidden = true;
    turbineRegMountEl.hidden = true;
    coolingRegMountEl.hidden = true;
    regSlot.append(overviewRegMountEl, crossRegMountEl, turbineRegMountEl, coolingRegMountEl);
    registryPaneEl.appendChild(regSlot);

    body.append(oduPaneEl, alarmsPaneEl, trendsPaneEl, registryPaneEl);
    dockEl.appendChild(body);

    buildAlarmsPane();
    buildTrendsPane();
    renderOdu();
    renderRegistry();
  }

  function mountZonePanels() {
    if (window.containmentView?.panel && crossRegMountEl && window.containmentView.panel.parentElement !== crossRegMountEl) {
      crossRegMountEl.appendChild(window.containmentView.panel);
    }
    if (turbineZone?.panel && turbineRegMountEl && turbineZone.panel.parentElement !== turbineRegMountEl) {
      turbineRegMountEl.appendChild(turbineZone.panel);
    }
    if (coolingZone?.panel && coolingRegMountEl && coolingZone.panel.parentElement !== coolingRegMountEl) {
      coolingRegMountEl.appendChild(coolingZone.panel);
    }
  }

  // ---------- Обновление телеметрии, мнемосхем, табло и баннера ----------
  function refresh(force = false) {
    if (!ui.initialized) return;
    const s = S();
    if (!force && s.viewMode !== 'systems') return;

    shellEl.classList.toggle('is-paused', s.timeSpeed === 0);

    const sub = s.systemsSubMode || 'overview';
    if (sub === 'overview') {
      const ctnSvg = window.containmentView?.svg;
      if (ctnSvg && ovSlotCrossEl && ctnSvg.parentElement !== ovSlotCrossEl) {
        syncZoneMounts('overview');
      }
      window.SvbuMimics.refreshOverviewConnectors(ovConnectorSvgEl);
      turbineZone?.refresh(false);
      coolingZone?.refresh(false);
    } else if (sub === 'turbine') {
      turbineZone?.refresh(true);
    } else if (sub === 'cooling') {
      coolingZone?.refresh(true);
    }
    applyFrameTransform();

    ui.topUpdaters.forEach((fn) => fn());
    ui.oduUpdaters.forEach((fn) => fn());
    ui.alarmUpdaters.forEach((fn) => fn());

    // Расчёт сводного баннера сигнализации (постоянно виден в верхней полосе)
    const dangerList = [];
    const warnList = [];
    ALARMS.forEach((al) => {
      const st = al.check(s);
      if (st === 'danger') dangerList.push(al.label);
      else if (st === 'warn') warnList.push(al.label);
    });
    const total = dangerList.length + warnList.length;
    if (alarmBannerEl && alarmBannerTextEl) {
      if (dangerList.length) {
        alarmBannerEl.dataset.state = 'danger';
        alarmBannerTextEl.textContent = dangerList.length > 1 ? `${dangerList[0]} (+${total - 1})` : dangerList[0];
      } else if (warnList.length) {
        alarmBannerEl.dataset.state = 'warn';
        alarmBannerTextEl.textContent = warnList.length > 1 ? `${warnList[0]} (+${total - 1})` : warnList[0];
      } else {
        alarmBannerEl.dataset.state = '';
        alarmBannerTextEl.textContent = isMobileSvbu() ? 'НОРМА' : 'Сигнализация: НОРМА';
      }
    }
    if (tabBadgeEl) {
      tabBadgeEl.hidden = total === 0;
      tabBadgeEl.textContent = String(total);
      tabBadgeEl.dataset.state = dangerList.length ? 'danger' : (warnList.length ? 'warn' : '');
    }
    if (mobileTabBadgeEl) {
      mobileTabBadgeEl.hidden = total === 0;
      mobileTabBadgeEl.textContent = String(total);
      mobileTabBadgeEl.dataset.state = dangerList.length ? 'danger' : (warnList.length ? 'warn' : '');
    }

    mountZonePanels();
  }

  function onSubModeChange(sub) {
    if (!ui.initialized) return;
    if (tooltipEl) tooltipEl.style.display = 'none';
    syncZoneMounts(sub || 'overview');
    renderOdu();
    renderRegistry();
    refresh(true);
  }

  function onActivate(sub) {
    if (!ui.initialized) return;
    if (shellEl && !shellEl.dataset.mobilePane) {
      shellEl.dataset.mobilePane = ui.mobilePane || 'scheme';
    }
    onSubModeChange(sub);
    fitOverviewCanvas();
    if (ui.dockTab === 'trends' && typeof window.sampleCharts === 'function') {
      requestAnimationFrame(() => window.sampleCharts(performance.now(), true));
    }
  }

  function onZoneSelection(zoneId, activeN, cardData) {
    if (!ui.zoneSelections[zoneId]) return;
    ui.zoneSelections[zoneId].n = activeN;
    ui.zoneSelections[zoneId].card = cardData || null;
    if (activeN != null && S().systemsSubMode === zoneId) {
      setDockTab('odu', { syncMobile: false });
    }
    renderOdu();
  }

  function onContainmentSelection(activeN, cardData) {
    onZoneSelection('cross', activeN, cardData);
  }

  function init() {
    if (ui.initialized) return;
    shellEl = document.getElementById('svbuShell');
    topStripEl = document.getElementById('svbuTopStrip');
    mimicHostEl = document.getElementById('svbuMimicHost');
    dockEl = document.getElementById('svbuDock');
    if (!shellEl || !topStripEl || !mimicHostEl || !dockEl) return;

    buildTopStrip();
    buildMobileTabs();
    buildMimicFrames();
    bindMimicPanZoom();
    buildDock();

    window.addEventListener('resize', () => {
      if (shellEl) shellEl.dataset.mobilePane = ui.mobilePane || 'scheme';
      fitOverviewCanvas();
    });

    const lastLogBtn = document.getElementById('svbuLastLog');
    if (lastLogBtn) {
      lastLogBtn.addEventListener('click', () => {
        setDockTab('trends');
        clickTone(610);
      });
    }

    ui.initialized = true;
    syncZoneMounts(S().systemsSubMode || 'overview');
    setInterval(() => refresh(false), REFRESH_MS);
    refresh(true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.SvbuHMI = {
    init,
    refresh,
    onActivate,
    onSubModeChange,
    onZoneSelection,
    onContainmentSelection,
    setDockTab,
    showQuickPost: () => {
      clearNodeSelection();
      setDockTab('odu');
    }
  };
  window.refreshControlsPanel = () => refresh(true);
})();
