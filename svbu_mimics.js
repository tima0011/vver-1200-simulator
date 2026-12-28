/* ============================================================================
   svbu_mimics.js — ReactorLab // Мнемосхемы СВБУ ВВЭР-1200 (В-491, ЛАЭС-2)
   1) createZoneSchematic(cfg): фабрика детальных полноэкранных зон уровня
      containment_view.js (пины, трассировка связей, реестр, строка состояния)
   2) turbine  (18 поз.): Машинный зал (К-1200-6,8/50, 4×СПП, КЭН, ПНД, Д, ПЭН, ПВД)
   3) cooling  (11 поз.): 3-й контур (градирня PAB и брызгальный бассейн СБ)
   4) overview (2480×1580): Единый обзор энергоблока со встроенным разрезом ГО,
      машинным залом и 3-м контуром, соединёнными непрерывными магистралями
   Стили: Arctic Harbor + ГОСТ 14202-69 + ВВЭР (красный=вкл, зелёный=откл)
   Источники: [КН], [ТЦ] (СевГУ АЭС-1200), [Р2] (рис. 2.2.1, табл. 2.1.1, 2.2.1), [ARIS]
   ============================================================================ */
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const S = () => (typeof window.sim !== 'undefined' ? window.sim : {});
  const fx = (v, d = 1) => (typeof v === 'number' && isFinite(v) ? v.toFixed(d).replace('.', ',') : '—');
  const int = (v) => (typeof v === 'number' && isFinite(v) ? Math.round(v).toLocaleString('ru-RU') : '—');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function el(tag, cls, html) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
  }

  const stopCanvas = (node) => ['mousedown', 'click', 'wheel', 'mousemove', 'touchstart', 'touchmove', 'touchend', 'pointerdown'].forEach((ev) =>
    node.addEventListener(ev, (e) => e.stopPropagation(), { passive: ev !== 'wheel' }));

  // Помощники геометрии SVG для детальных зон
  function makeSvgBuilder(prefix) {
    const parts = [];
    const push = (s) => parts.push(s);
    const pts = (arr) => arr.map((p) => p.join(',')).join(' ');

    const pipe = (points, media, opts = {}) => {
      const d = 'M' + points.map((p) => p.join(',')).join(' L');
      const attrs = [
        'class="ctn-line' + (opts.extraCls ? ' ' + opts.extraCls : '') + '"',
        `data-media="${media}"`,
        opts.sys ? `data-sys="${opts.sys}"` : '',
        opts.key ? `data-key="${opts.key}"` : ''
      ].filter(Boolean).join(' ');
      const flowAttrs = opts.flow ? ` data-flow="${opts.flow}"` : '';
      const pipeCls = ['ctn-pipe', opts.thin ? 'ctn-thin' : '', opts.dashed ? 'svbu-dashed' : ''].filter(Boolean).join(' ');
      push(`<g ${attrs}>
        ${opts.halo === false ? '' : `<path class="ctn-halo" d="${d}"/>`}
        <path class="${pipeCls}" d="${d}"/>
        ${opts.rad ? `<path class="ctn-rings" d="${d}"/>` : ''}
        ${opts.flow ? `<path class="ctn-flow"${flowAttrs} d="${d}"/>` : ''}
        ${opts.key ? `<path class="ctn-trace" d="${d}"/>` : ''}
      </g>`);
    };

    const component = (n, inner) => {
      push(`<g class="ctn-node" data-n="${n}">${inner}</g>`);
    };

    const valve = (x, y, vert, id, cls = 'ctn-valve') => {
      const tr = vert ? ` transform="rotate(90 ${x} ${y})"` : '';
      return `<polygon${id ? ` id="${id}"` : ''} class="${cls}" points="${x - 8},${y - 5} ${x + 8},${y + 5} ${x + 8},${y - 5} ${x - 8},${y + 5}"${tr}/>`;
    };

    const pump = (cx, cy, r, dir = 'right') => {
      const dirs = {
        right: `${cx - r * 0.35},${cy - r * 0.55} ${cx + r * 0.6},${cy} ${cx - r * 0.35},${cy + r * 0.55}`,
        left: `${cx + r * 0.35},${cy - r * 0.55} ${cx - r * 0.6},${cy} ${cx + r * 0.35},${cy + r * 0.55}`,
        up: `${cx - r * 0.55},${cy + r * 0.35} ${cx},${cy - r * 0.6} ${cx + r * 0.55},${cy + r * 0.35}`
      };
      return `<circle class="ctn-pump" cx="${cx}" cy="${cy}" r="${r}"/><polygon class="ctn-pump-tri" points="${dirs[dir] || dirs.right}"/>`;
    };

    const level = (id, x, y, w, h, frac, hatchId, clipId) => {
      const lh = (h * frac).toFixed(1);
      const ly = (y + h * (1 - frac)).toFixed(1);
      return `<g id="${id}" data-top="${y}" data-h="${h}"${clipId ? ` clip-path="url(#${clipId})"` : ''}>
        <rect class="ctn-level-fill" x="${x}" y="${ly}" width="${w}" height="${lh}" fill="url(#${hatchId})"/>
        <line class="ctn-level-line" x1="${x}" y1="${ly}" x2="${x + w}" y2="${ly}"/>
      </g>`;
    };

    const label = (x, y, text, anchor = 'middle', cls = 'ctn-small') => {
      push(`<text class="ctn-label ${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`);
    };

    const defs = () => `
      <defs>
        <pattern id="${prefix}Concrete" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill="#E2E8F0"/><line x1="0" y1="0" x2="0" y2="7" stroke="#94A3B8" stroke-width="1"/>
        </pattern>
        <pattern id="${prefix}WaterHatch" width="6" height="4" patternUnits="userSpaceOnUse">
          <rect width="6" height="4" fill="#F0FDF4"/><line x1="0" y1="2" x2="6" y2="2" stroke="#86EFAC" stroke-width="1"/>
        </pattern>
        <pattern id="${prefix}CoolHatch" width="6" height="4" patternUnits="userSpaceOnUse">
          <rect width="6" height="4" fill="#ECFDF5"/><line x1="0" y1="2" x2="6" y2="2" stroke="#6EE7B7" stroke-width="1"/>
        </pattern>
      </defs>`;

    const legendBox = (x, y) => `
      <g class="ctn-legend-svg" transform="translate(${x}, ${y})">
        <rect class="ctn-legend-box" x="0" y="0" width="282" height="120" rx="4"/>
        <line x1="10" y1="18" x2="34" y2="18" stroke="#15803D" stroke-width="3"/><text x="40" y="22">Вода</text>
        <line x1="10" y1="38" x2="34" y2="38" stroke="#DC2626" stroke-width="3"/><text x="40" y="42">Пар</text>
        <line x1="10" y1="58" x2="34" y2="58" stroke="#2563EB" stroke-width="3"/><text x="40" y="62">Воздух</text>
        <line x1="10" y1="78" x2="34" y2="78" stroke="#334155" stroke-width="2.5"/><text x="40" y="82">Электролиния</text>
        <circle cx="148" cy="18" r="6" fill="#DC2626"/><text x="160" y="22">включено / открыто</text>
        <circle cx="148" cy="38" r="6" fill="#16A34A"/><text x="160" y="42">отключено / закрыто</text>
        <text class="ctn-legend-note" x="10" y="106">Окраска сред по ГОСТ 14202-69 · профиль ВВЭР</text>
      </g>`;

    return { parts, push, pts, pipe, component, valve, pump, level, label, defs, legendBox };
  }

  // ==========================================================================
  // 1. ФАБРИКА ПОЛНОЭКРАННЫХ ЗОН С ИНСПЕКТОРОМ, ТРАССИРОВКОЙ И РЕЕСТРОМ
  // ==========================================================================
  function createZoneSchematic(cfg) {
    const ITEM_BY_N = new Map(cfg.items.map((it) => [it.n, it]));
    const SHORT = new Map(cfg.items.map((it) => [it.n, it.short || it.name]));
    const nodeName = (x) => (typeof x === 'number' ? (SHORT.get(x) || String(x)) : x);
    const endA = (e) => e.la || nodeName(e.a);
    const endB = (e) => e.lb || nodeName(e.b);
    const edgesOf = (n) => cfg.edges.filter((e) => e.a === n || e.b === n);

    function connectionsOf(n) {
      const inp = [];
      const out = [];
      const both = [];
      edgesOf(n).forEach((e) => {
        if (e.both) both.push(`${e.name} (с: ${e.a === n ? endB(e) : endA(e)})`);
        else if (e.b === n) inp.push(`${e.name} (от: ${endA(e)})`);
        else out.push(`${e.name} (к: ${endB(e)})`);
      });
      return { inp, out, both };
    }

    function findLoop(sel) {
      const adj = new Map();
      cfg.edges.forEach((e) => {
        if (!e.loop || !sel.has(e.a) || !sel.has(e.b)) return;
        if (!adj.has(e.a)) adj.set(e.a, new Set());
        adj.get(e.a).add(e.b);
      });
      for (const start of adj.keys()) {
        const stack = [[start, [start]]];
        while (stack.length) {
          const [v, path] = stack.pop();
          for (const w of adj.get(v) || []) {
            if (w === start && path.length > 1) return [...path, start];
            if (!path.includes(w)) stack.push([w, [...path, w]]);
          }
        }
      }
      return null;
    }

    const selected = new Set();
    const activeGroups = new Set(cfg.groups.map((g) => g.id));
    let activeN = null;
    let flyoutOpen = false;
    let traceMode = false;
    let hoverN = null;

    const root = el('div', 'ctn-root is-svbu svbu-zone-root');
    root.id = cfg.rootId;
    root.setAttribute('aria-label', cfg.title);
    root.style.display = 'none';

    const stage = el('div', 'ctn-stage', cfg.buildSvg());
    const svgEl = stage.querySelector('svg');
    const tooltip = el('div', 'ctn-tooltip');
    stage.appendChild(tooltip);

    const corner = el('div', 'ctn-corner');
    const selChipEl = el('div', 'ctn-selchip', '<span class="ctn-selchip-text"></span><button type="button" class="ctn-selchip-reset">Сбросить</button>');
    selChipEl.hidden = true;
    selChipEl.querySelector('.ctn-selchip-reset').addEventListener('click', clearSelection);
    corner.appendChild(selChipEl);
    stage.appendChild(corner);

    const statusEl = el('div', 'ctn-status');
    statusEl.hidden = true;
    stage.appendChild(statusEl);

    const flyoutEl = el('aside', 'ctn-flyout');
    flyoutEl.setAttribute('aria-label', 'Параметры и связи');
    stage.appendChild(flyoutEl);
    [corner, statusEl, flyoutEl].forEach(stopCanvas);

    // Реестр позиций (монтируется во вкладку Реестр правой стойки)
    const panel = el('aside', 'ctn-panel');
    panel.innerHTML = `
      <div class="ctn-panel-inner">
        <div class="ctn-panel-head">
          <div class="ctn-panel-top">
            <div>
              <div class="ctn-panel-title">${cfg.registryTitle}</div>
              <div class="ctn-panel-sub">${cfg.registrySub}</div>
            </div>
          </div>
          <input class="ctn-search" type="search" placeholder="Поиск: номер, KKS или название" aria-label="Поиск оборудования">
          <div class="ctn-chips"></div>
        </div>
        <div class="ctn-list" role="list"></div>
      </div>`;
    const searchEl = panel.querySelector('.ctn-search');
    const listEl = panel.querySelector('.ctn-list');
    const chipsEl = panel.querySelector('.ctn-chips');

    cfg.groups.forEach((g) => {
      const b = el('button', 'ctn-chip on', `<i style="background:${g.color}"></i>${g.title}`);
      b.type = 'button';
      b.dataset.group = g.id;
      b.addEventListener('click', () => {
        if (activeGroups.has(g.id) && activeGroups.size === cfg.groups.length) {
          activeGroups.clear();
          activeGroups.add(g.id);
        } else if (activeGroups.has(g.id)) {
          activeGroups.delete(g.id);
          if (activeGroups.size === 0) cfg.groups.forEach((x) => activeGroups.add(x.id));
        } else {
          activeGroups.add(g.id);
        }
        chipsEl.querySelectorAll('.ctn-chip').forEach((c) => c.classList.toggle('on', activeGroups.has(c.dataset.group)));
        renderList();
        applyHighlight();
      });
      chipsEl.appendChild(b);
    });
    searchEl.addEventListener('input', () => { renderList(); applyHighlight(); });
    stopCanvas(panel);

    root.appendChild(stage);

    function matches(it) {
      if (!activeGroups.has(it.group)) return false;
      const q = (searchEl.value || '').trim().toLowerCase();
      if (!q) return true;
      return String(it.n) === q || it.name.toLowerCase().includes(q) || it.code.toLowerCase().includes(q);
    }

    function pillOf(it) {
      const st = it.state();
      return { level: st.level, text: STATE_LABEL[st.level] || st.level };
    }

    const STATE_LABEL = { ok: 'Норма', idle: 'Резерв', struct: 'Конструктив', warn: 'Внимание', danger: 'Авария', active: 'В работе' };

    function renderList() {
      listEl.innerHTML = '';
      let shown = 0;
      cfg.groups.forEach((g) => {
        const items = cfg.items.filter((it) => it.group === g.id && matches(it));
        if (!items.length) return;
        listEl.appendChild(el('div', 'ctn-group-title', `<i style="background:${g.color}"></i>${g.title}<span>${items.length}</span>`));
        items.forEach((it) => {
          const row = el('div', 'ctn-row', `
            <label class="ctn-check" title="Добавить в выбор"><input type="checkbox" aria-label="Выбрать: ${it.name}"></label>
            <span class="ctn-row-num">${it.n}</span>
            <span class="ctn-row-text"><b>${it.name}</b><small>${it.code}</small></span>
            <span class="ctn-dot" data-state="ok"></span>`);
          row.dataset.n = it.n;
          row.setAttribute('role', 'listitem');
          row.tabIndex = 0;
          const cb = row.querySelector('input');
          cb.checked = selected.has(it.n);
          cb.addEventListener('change', () => toggle(it.n, cb.checked));
          row.querySelector('.ctn-check').addEventListener('click', (e) => e.stopPropagation());
          row.addEventListener('click', (e) => pick(it.n, e, false));
          row.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(it.n, e, false); }
          });
          row.addEventListener('mouseenter', () => { hoverN = it.n; applyHighlight(); });
          row.addEventListener('mouseleave', () => { hoverN = null; applyHighlight(); });
          listEl.appendChild(row);
          shown++;
        });
      });
      if (!shown) listEl.appendChild(el('div', 'ctn-empty', 'Ничего не найдено'));
      applyHighlight();
      refreshStates();
    }

    function getCardData(n) {
      const it = ITEM_BY_N.get(n);
      if (!it) return null;
      const conn = connectionsOf(it.n);
      const hasConnections = !!(conn.inp.length || conn.out.length || conn.both.length);
      const grp = cfg.groups.find((g) => g.id === it.group);
      return {
        n: it.n,
        name: it.name,
        code: it.code,
        groupTitle: grp ? grp.title : '',
        purpose: it.purpose,
        params: it.params(),
        conn,
        hasConnections,
        traceMode,
        faceplate: it.faceplate || cfg.defaultFaceplate,
        crossLink: it.crossLink || null
      };
    }

    function toggle(n, on) {
      if (on) { selected.add(n); activeN = n; } else selected.delete(n);
      afterSelectionChange();
    }

    function pick(n, e, fromScheme) {
      const additive = e && (e.ctrlKey || e.metaKey || e.shiftKey);
      if (n == null) {
        if (!additive) selected.clear();
      } else if (additive) {
        if (selected.has(n)) selected.delete(n); else { selected.add(n); activeN = n; }
      } else if (selected.size === 1 && selected.has(n)) {
        selected.clear();
      } else {
        selected.clear();
        selected.add(n);
        activeN = n;
      }
      afterSelectionChange();
      if (n != null && fromScheme && selected.has(n)) {
        const row = listEl.querySelector(`.ctn-row[data-n="${n}"]`);
        if (row) {
          const top = row.offsetTop - listEl.clientHeight / 2 + row.offsetHeight / 2;
          listEl.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
      }
    }

    function clearSelection() {
      selected.clear();
      afterSelectionChange();
    }

    function afterSelectionChange() {
      if (!selected.has(activeN)) activeN = selected.size ? [...selected][selected.size - 1] : null;
      if (!selected.size) flyoutOpen = false;
      listEl.querySelectorAll('.ctn-row').forEach((row) => {
        const cb = row.querySelector('input');
        if (cb) cb.checked = selected.has(+row.dataset.n);
      });
      applyHighlight();
      renderSelection();
    }

    function cardHtml(it) {
      const conn = connectionsOf(it.n);
      const hasConn = !!(conn.inp.length || conn.out.length || conn.both.length);
      const connHtml = hasConn
        ? `<ul class="ctn-conn-list">
            ${conn.inp.map((t) => `<li><b>Вход:</b> ${t}</li>`).join('')}
            ${conn.out.map((t) => `<li><b>Выход:</b> ${t}</li>`).join('')}
            ${conn.both.map((t) => `<li><b>Связь:</b> ${t}</li>`).join('')}
          </ul>`
        : '<p class="ctn-conn-none">Трубопроводных связей нет (пассивный конструктив)</p>';
      return `
        <div class="ctn-card" data-card="${it.n}">
          <div class="ctn-card-head">
            <span class="ctn-row-num big">${it.n}</span>
            <div class="ctn-card-title">
              <div class="ctn-detail-name">${it.name}</div>
              <div class="ctn-card-meta"><span class="ctn-pill" data-fly-pill></span><span class="ctn-detail-code">${it.code}</span></div>
            </div>
            <button type="button" class="ctn-close ctn-fly-close" aria-label="Закрыть карточку" title="Закрыть карточку">✕</button>
          </div>
          <table class="ctn-table">
            <thead><tr><th>Параметр</th><th>Значение</th></tr></thead>
            <tbody>${it.params().map(([k], i) => `<tr><td>${k}</td><td><span class="ctn-val" data-pv="${i}"></span> <span class="ctn-unit" data-pu="${i}"></span></td></tr>`).join('')}</tbody>
          </table>
          <div class="ctn-conn">
            <div class="ctn-conn-head">
              <span>Технологические связи</span>
              <button type="button" class="ctn-trace-btn${hasConn && traceMode ? ' on' : ''}" aria-pressed="${hasConn && traceMode}"${hasConn ? '' : ' disabled'}>⮀ Трассировка связей</button>
            </div>
            ${connHtml}
          </div>
          <details class="ctn-spec">
            <summary>Техническое описание</summary>
            <p>${it.purpose}</p>
          </details>
        </div>`;
    }

    function summaryHtml() {
      const direct = cfg.edges.filter((e) => selected.has(e.a) && selected.has(e.b));
      const loop = findLoop(selected);
      const loopText = loop
        ? `<span class="ctn-sum-yes">да</span> — ${loop.map((n) => nodeName(n)).join(' → ')}`
        : '<span class="ctn-sum-no">нет</span>';
      return `
        <div class="ctn-summary">
          <div class="ctn-summary-title">Сводка связей контура</div>
          <div class="ctn-summary-row">Замкнутый контур циркуляции: ${loopText}</div>
          ${direct.length
            ? `<ul class="ctn-conn-list">${direct.map((e) => `<li>${endA(e)} ${e.both ? '↔' : '→'} ${endB(e)}: ${e.name}</li>`).join('')}</ul>`
            : '<p class="ctn-conn-none">Прямых трубопроводных связей между выбранными позициями нет.</p>'}
        </div>`;
    }

    function renderSelection() {
      selChipEl.hidden = selected.size < 2;
      selChipEl.querySelector('.ctn-selchip-text').textContent = `Выбрано: ${selected.size}`;

      if (activeN == null) {
        statusEl.hidden = true;
        statusEl.innerHTML = '';
      } else {
        const it = ITEM_BY_N.get(activeN);
        const list = [...selected];
        const switcher = list.length > 1
          ? `<div class="ctn-st-tabs" role="tablist">${list.map((n) =>
            `<button type="button" role="tab" class="ctn-st-tab${n === activeN ? ' on' : ''}" data-tab="${n}" aria-selected="${n === activeN}" title="${ITEM_BY_N.get(n).name}">${n}</button>`).join('')}</div>`
          : '';
        const headParams = it.params().slice(0, 2);
        statusEl.hidden = false;
        statusEl.innerHTML = `
          ${switcher}
          <span class="ctn-row-num">${it.n}</span>
          <b class="ctn-st-name">${it.name}</b>
          <span class="ctn-pill" data-st-pill></span>
          <span class="ctn-st-params">${headParams.map((p, i) =>
            `<span class="ctn-st-param"><span class="ctn-st-sym">${p[0]}:</span> <span class="ctn-val" data-sv="${i}">${p[1]}</span> <span class="ctn-unit">${p[2] || ''}</span></span>`).join('')}</span>
          <span class="ctn-st-actions">
            <button type="button" class="ctn-st-btn ctn-st-more${flyoutOpen ? ' on' : ''}" aria-expanded="${flyoutOpen}">⚙ Параметры и связи ${flyoutOpen ? '▴' : '▾'}</button>
            <button type="button" class="ctn-st-btn ctn-st-close" aria-label="Снять выбор" title="Снять выбор">✕</button>
          </span>`;
        statusEl.querySelectorAll('.ctn-st-tab').forEach((b) => b.addEventListener('click', () => {
          activeN = +b.dataset.tab;
          applyHighlight();
          renderSelection();
        }));
        statusEl.querySelector('.ctn-st-more').addEventListener('click', () => {
          flyoutOpen = !flyoutOpen;
          renderSelection();
        });
        statusEl.querySelector('.ctn-st-close').addEventListener('click', () => {
          if (selected.size > 1) toggle(activeN, false); else clearSelection();
        });
      }

      flyoutEl.classList.toggle('open', flyoutOpen && activeN != null);
      if (flyoutOpen && activeN != null) {
        flyoutEl.innerHTML = cardHtml(ITEM_BY_N.get(activeN)) + (selected.size > 1 ? summaryHtml() : '');
        flyoutEl.querySelector('.ctn-fly-close').addEventListener('click', () => {
          flyoutOpen = false;
          renderSelection();
        });
        const traceBtn = flyoutEl.querySelector('.ctn-trace-btn');
        if (traceBtn && !traceBtn.disabled) {
          traceBtn.addEventListener('click', (e) => {
            traceMode = !traceMode;
            e.currentTarget.classList.toggle('on', traceMode);
            e.currentTarget.setAttribute('aria-pressed', String(traceMode));
            applyHighlight();
          });
        }
      } else {
        flyoutEl.innerHTML = '';
      }
      refreshStates();
      if (window.SvbuHMI && typeof window.SvbuHMI.onZoneSelection === 'function') {
        window.SvbuHMI.onZoneSelection(cfg.id, activeN, activeN != null ? getCardData(activeN) : null);
      }
    }

    function applyHighlight() {
      if (!svgEl) return;
      const visibleSet = new Set(cfg.items.filter(matches).map((it) => it.n));
      const isolate = activeGroups.size !== cfg.groups.length;
      const filtered = visibleSet.size !== cfg.items.length;
      const hasSel = selected.size > 0;

      const traceKeys = new Set();
      const partners = new Set();
      if (traceMode && hasSel) {
        cfg.edges.forEach((e) => {
          if (!selected.has(e.a) && !selected.has(e.b)) return;
          e.keys.forEach((k) => traceKeys.add(k));
          [e.a, e.b].forEach((x) => { if (typeof x === 'number' && !selected.has(x)) partners.add(x); });
        });
      }

      svgEl.querySelectorAll('[data-n]').forEach((node) => {
        const n = +node.dataset.n;
        const sel = selected.has(n);
        let dim = false;
        let off = false;
        let iso = false;
        if (hasSel) dim = !sel && !partners.has(n) && n !== hoverN;
        else if (isolate) { if (visibleSet.has(n)) iso = true; else off = true; }
        else if (filtered) dim = !visibleSet.has(n);
        node.classList.toggle('is-focus', n === hoverN);
        node.classList.toggle('is-selected', sel);
        node.classList.toggle('is-active', sel && n === activeN && selected.size > 1);
        node.classList.toggle('is-partner', partners.has(n));
        node.classList.toggle('is-dim', dim);
        node.classList.toggle('is-off-sys', off);
        node.classList.toggle('is-iso', iso);
      });
      svgEl.querySelectorAll('.ctn-line').forEach((line) => {
        const inSys = activeGroups.has(line.dataset.sys);
        const traced = traceKeys.has(line.dataset.key);
        line.classList.toggle('is-trace', traced);
        line.classList.toggle('is-off-sys', isolate && !hasSel && !inSys);
        line.classList.toggle('is-iso', isolate && !hasSel && inSys);
        line.classList.toggle('is-dim', hasSel && !traced);
        line.classList.toggle('is-far', hasSel && traceMode && !traced);
      });
      stage.classList.toggle('has-selection', hasSel);
      listEl.querySelectorAll('.ctn-row').forEach((row) => {
        const n = +row.dataset.n;
        row.classList.toggle('is-hover', n === hoverN);
        row.classList.toggle('is-selected', selected.has(n));
      });
    }

    function showTooltip(n, e) {
      const it = ITEM_BY_N.get(n);
      if (!it) return;
      const pill = pillOf(it);
      const ps = it.params().slice(0, 3);
      tooltip.innerHTML = `<div class="ctn-tt-head"><span class="ctn-row-num">${it.n}</span><b>${it.name}</b></div>
        <div class="ctn-tt-code">${it.code}</div>
        <div class="ctn-tt-pill"><span class="ctn-pill" data-state="${pill.level}">${pill.text}</span></div>
        <table class="ctn-table ctn-table-tt"><tbody>${ps.map(([k, v, u]) => `<tr><td>${k}</td><td><span class="ctn-val">${v}</span> <span class="ctn-unit">${u}</span></td></tr>`).join('')}</tbody></table>`;
      tooltip.style.display = 'block';
      const r = stage.getBoundingClientRect();
      let x = e.clientX - r.left + 16;
      let y = e.clientY - r.top + 16;
      const tw = tooltip.offsetWidth;
      const th = tooltip.offsetHeight;
      if (x + tw > r.width - 8) x = e.clientX - r.left - tw - 16;
      if (y + th > r.height - 8) y = e.clientY - r.top - th - 16;
      tooltip.style.left = Math.max(8, x) + 'px';
      tooltip.style.top = Math.max(8, y) + 'px';
    }

    function refreshStates() {
      if (!svgEl) return;
      cfg.items.forEach((it) => {
        const st = it.state();
        const row = listEl.querySelector(`.ctn-row[data-n="${it.n}"] .ctn-dot`);
        if (row) row.dataset.state = st.level;
        svgEl.querySelectorAll(`.ctn-pin[data-n="${it.n}"]`).forEach((p) => { p.dataset.state = st.level; });
      });
      if (activeN == null) return;
      const it = ITEM_BY_N.get(activeN);
      const pill = pillOf(it);
      stage.querySelectorAll('[data-st-pill], [data-fly-pill]').forEach((p) => {
        p.dataset.state = pill.level;
        if (p.textContent !== pill.text) p.textContent = pill.text;
      });
      it.params().slice(0, 2).forEach((p, i) => {
        const sv = statusEl.querySelector(`[data-sv="${i}"]`);
        if (sv && sv.textContent !== p[1]) sv.textContent = p[1];
      });
      if (flyoutOpen) {
        it.params().forEach(([, v, u], i) => {
          const pv = flyoutEl.querySelector(`[data-pv="${i}"]`);
          const pu = flyoutEl.querySelector(`[data-pu="${i}"]`);
          if (pv && pv.textContent !== v) pv.textContent = v;
          if (pu && pu.textContent !== u) pu.textContent = u;
        });
      }
    }

    // Хелперы для живого обновления SVG
    const svgHelpers = {
      setFlow(name, on, speedPct) {
        const show = Boolean(on) && S().showParticles !== false;
        svgEl.querySelectorAll(`.ctn-flow[data-flow="${name}"]`).forEach((p) => {
          p.classList.toggle('on', show);
          if (show) {
            const dur = Math.max(0.5, Math.min(6, 1.4 * 100 / Math.max(5, speedPct || 100)));
            p.style.animationDuration = dur.toFixed(2) + 's';
          }
        });
      },
      setPump(id, on, coasting = false) {
        const g = svgEl.querySelector('#' + id);
        if (!g) return;
        g.classList.toggle('is-on', !!on);
        g.classList.toggle('is-coast', !!coasting);
      },
      setValve(id, open) {
        const v = svgEl.querySelector('#' + id);
        if (v) v.classList.toggle('open', !!open);
      },
      setLevel(id, frac) {
        const g = svgEl.querySelector('#' + id);
        if (!g) return;
        const f = clamp(frac || 0, 0, 1);
        const top = +g.dataset.top;
        const h = +g.dataset.h;
        const y = (top + h * (1 - f)).toFixed(1);
        const rect = g.querySelector('rect');
        const line = g.querySelector('line');
        if (rect) { rect.setAttribute('y', y); rect.setAttribute('height', (h * f).toFixed(1)); }
        if (line) { line.setAttribute('y1', y); line.setAttribute('y2', y); }
      },
      setText(id, txt) {
        const n = svgEl.querySelector('#' + id);
        if (n && n.textContent !== txt) n.textContent = txt;
      }
    };

    svgEl.addEventListener('mousemove', (e) => {
      if (svgEl.classList.contains('is-overview-mode')) return;
      if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;
      const node = e.target.closest('[data-n]');
      const n = node ? +node.dataset.n : null;
      if (n !== hoverN) {
        hoverN = n;
        applyHighlight();
      }
      if (n) showTooltip(n, e); else tooltip.style.display = 'none';
    });
    svgEl.addEventListener('mouseleave', () => {
      if (svgEl.classList.contains('is-overview-mode')) return;
      hoverN = null;
      tooltip.style.display = 'none';
      applyHighlight();
    });
    svgEl.addEventListener('click', (e) => {
      if (svgEl.classList.contains('is-overview-mode')) return;
      const cam = window.canvasCam;
      if (cam && cam.movedDuringDrag) return;
      const node = e.target.closest('[data-n]');
      pick(node ? +node.dataset.n : null, e, true);
    });

    renderList();
    renderSelection();

    return {
      id: cfg.id,
      root,
      stage,
      panel,
      items: cfg.items,
      edges: cfg.edges,
      get svg() { return svgEl; },
      select: (n) => pick(n, null, true),
      clear: () => clearSelection(),
      hasSelection: () => selected.size > 0,
      toggleTrace: () => { traceMode = !traceMode; applyHighlight(); renderSelection(); },
      getCardData,
      setVisible: (show) => {
        root.style.display = show ? 'grid' : 'none';
        if (!show) tooltip.style.display = 'none';
      },
      setOverviewMode: (on) => {
        svgEl.classList.toggle('is-overview-mode', !!on);
        if (on) {
          hoverN = null;
          tooltip.style.display = 'none';
          svgEl.style.transform = '';
          svgEl.style.transformOrigin = '';
        }
      },
      restoreSvg: () => {
        if (svgEl.parentElement !== stage) stage.insertBefore(svgEl, stage.firstChild);
        svgEl.classList.remove('is-overview-mode');
        svgEl.style.transform = '';
        svgEl.style.transformOrigin = '';
      },
      applyCam: (cam) => {
        if (!cam) return;
        const r = stage.getBoundingClientRect();
        svgEl.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.zoom})`;
        svgEl.style.transformOrigin = `${r.width / 2}px ${r.height / 2}px`;
      },
      refresh: (updateDomStates = true) => {
        const running = (typeof S().timeScale === 'number' ? S().timeScale : 1) !== 0;
        root.classList.toggle('is-paused', !running);
        svgEl.classList.toggle('is-paused', !running);
        cfg.refreshSvg(svgEl, svgHelpers, S());
        if (updateDomStates) refreshStates();
      }
    };
  }

  // ==========================================================================
  // 2. ЗОНА 2: МАШИННЫЙ ЗАЛ И СИСТЕМЫ 2-ГО КОНТУРА (18 ПОЗИЦИЙ)
  // ==========================================================================
  function createTurbineZone() {
    const groups = [
      { id: 'steam', title: 'Свежий пар и СРК', color: '#DC2626' },
      { id: 'turb', title: 'Турбогенератор', color: '#334155' },
      { id: 'cond', title: 'Конденсация и КЭН', color: '#0284C7' },
      { id: 'feed', title: 'Питательная вода', color: '#15803D' }
    ];

    const ok = (text) => ({ level: 'ok', text });
    const idle = (text) => ({ level: 'idle', text });
    const warn = (text) => ({ level: 'warn', text });
    const danger = (text) => ({ level: 'danger', text });
    const active = (text) => ({ level: 'active', text });

    const items = [
      {
        n: 1, group: 'steam', name: 'Главные паропроводы и паровая камера', code: '1LBA · 10UJE · 4 × Ду 600→800', short: 'Гл. паропроводы 1LBA',
        purpose: 'Подача насыщенного пара (6,9…7,0 МПа, 285,8 °C, ~1602 т/ч на петлю) от четырёх парогенераторов ПГВ-1000МКП через паровые камеры 10UJE к турбине. Перемычки выравнивают давление перед ЦВД.',
        pin: [64, 184], faceplate: 'steamDump',
        state: () => (S().steamHeaderPressMPa > 8.2 || S().steamHeaderPressMPa < 4.5 ? danger('Давление за пределом') : S().steamHeaderPressMPa > 7.3 ? warn('Рост P₂') : ok('Давление в норме')),
        params: () => [
          ['Давление пара (P₂)', fx(S().steamHeaderPressMPa, 2), 'МПа (ном. 7,0)'],
          ['Температура пара (T₂)', fx(S().steamTempC, 1), '°C (ном. 285,8)'],
          ['Суммарный расход', int(4 * 1602 * clamp((S().turbineValvePct || 0) / 100, 0, 1.1)), 'т/ч (ном. 6408)']
        ]
      },
      {
        n: 2, group: 'steam', name: 'Быстрозапорный отсечной клапан (БЗОК)', code: '1LBA · 4 шт. · время закрытия ≤ 5 с [Р2]', short: 'БЗОК',
        purpose: 'Отсечение аварийного ПГ по пару при ΔTнас(1К−2К) > 70 °C и P₂ < 5,53 МПа, повышении уровня ПГ на +300 мм, снижении на −900 мм или течи 1К→2К ([ТЦ] с. 18). За БЗОК установлены отсечные электроприводные задвижки.',
        pin: [84, 246], faceplate: 'steamDump',
        state: () => ((S().turbineValvePct || 0) > 1 ? ok('Открыты (штатный режим)') : idle('Закрыты')),
        params: () => [
          ['Положение (4 линии)', (S().turbineValvePct || 0) > 1 ? 'открыт' : 'закрыт', 'время закр. 4–10 с ([ТЦ])'],
          ['Расчётные параметры', '8,1 / 300', 'МПа / °C ([ТЦ] с. 18)'],
          ['Среда', 'пар / ПВС', 'паровой привод']
        ]
      },
      {
        n: 3, group: 'steam', name: 'ИПУ ПГ и БРУ-А (сброс в атмосферу)', code: '1LBA · 8 ИПУ ПГ + 4 БРУ-А ([ТЦ] с. 15–17)', short: 'ИПУ ПГ / БРУ-А',
        purpose: 'Защита ПГ от переопрессовки и аварийное расхолаживание при запрете сброса в конденсатор: 8 ИПУ ПГ (откр. 8,7 / 8,9 МПа, закр. 7,85 МПа, 1050 т/ч) и 4 БРУ-А (откр. 7,7 / закр. 6,95 / рег. 7,3 МПа, 1000 т/ч).',
        pin: [152, 92], faceplate: 'steamDump',
        state: () => (S().ipuSg1Open || S().ipuSg2Open ? danger('ИПУ ПГ открыт!') : S().bruAOpen ? warn('БРУ-А сбрасывает пар') : ok('Закрыты (ожидание)')),
        params: () => [
          ['ИПУ ПГ (8 × 1050 т/ч)', S().ipuSg1Open || S().ipuSg2Open ? 'открыт' : 'закрыт', '8,7 / 8,9 → 7,85 МПа'],
          ['БРУ-А (4 × 1000 т/ч)', S().bruAOpen ? 'открыт' : 'закрыт', '7,7 / рег. 7,3 МПа'],
          ['Сброс тепла (Σ)', fx(S().steamDumpMW, 1), 'МВт']
        ]
      },
      {
        n: 4, group: 'steam', name: 'Блоки стопорно-регулирующих клапанов (СРК)', code: '4 БПВД · отм. +13,1…+14,3 м [ТЦ]', short: 'СРК турбины',
        purpose: 'Четыре блока парораспределения перед ЦВД: дозируют расход свежего пара на турбину К-1200-6,8/50 и мгновенно прекращают подачу пара при срабатывании защиты.',
        pin: [218, 246], faceplate: 'turbine',
        state: () => ((S().turbineValvePct || 0) > 1 ? active(`Открытие ${fx(S().turbineValvePct, 0)} %`) : idle('Закрыты (отсечка)')),
        params: () => [
          ['Положение РК', fx(S().turbineValvePct, 1), '%'],
          ['Давление перед СРК', fx(S().steamHeaderPressMPa, 2), 'МПа'],
          ['Размещение', 'отм. +13,1…+14,3', 'м (10UMA)']
        ]
      },
      {
        n: 5, group: 'steam', name: 'БРУ-К (сброс пара в конденсатор)', code: 'KKS MAN · 8 × 510 т/ч · 60 % ном. расхода', short: 'БРУ-К',
        purpose: 'Восемь быстродействующих редукционных установок сброса пара в конденсатор при разогреве, расхолаживании и резких сбросах нагрузки (откр. 7,3 / закр. 6,8 / рег. 6,9 ± 0,1 МПа; без питания или вакуума недоступны).',
        pin: [232, 326], faceplate: 'steamDump',
        state: () => (S().bruKOpen ? warn('Сброс пара в конденсатор') : S().acPower === false ? danger('Нет питания СН') : ok('Готовность (закрыты)')),
        params: () => [
          ['Клапаны БРУ-К (8 шт.)', S().bruKOpen ? 'открыты' : 'закрыты', '510 т/ч каждый'],
          ['Уставки откр / рег / закр', '7,3 / 6,9 / 6,8', 'МПа ([ТЦ] с. 17)'],
          ['Сброс пара (Σ)', fx(S().steamDumpMW, 1), 'МВт']
        ]
      },
      {
        n: 6, group: 'turb', name: 'Цилиндр высокого давления (ЦВД)', code: 'К-1200-6,8/50 · Pнач 6,8 МПа · 283,8 °C', short: 'ЦВД',
        purpose: 'Первая часть пятицилиндровой тихоходной/быстроходной (3000 об/мин, 50 Гц) паровой турбины ЛМЗ К-1200-6,8/50. Отбор пара после 2-й ступени идёт на I ступень ПП СПП-1200 и ПВД-6.',
        pin: [308, 134], faceplate: 'turbine',
        state: () => ((S().turbineRpm || 0) >= 2950 ? ok('3000 об/мин (работа)') : (S().turbineRpm || 0) > 100 ? warn('Разворот / выбег') : idle('Остановлена')),
        params: () => [
          ['Частота вращения ротора', int(S().turbineRpm), 'об/мин'],
          ['P / T на входе (ном.)', '6,8 / 283,8', 'МПа / °C ([Р2])'],
          ['Влажность на выхлопе', '16,88', '% → в СПП ([ТЦ])']
        ]
      },
      {
        n: 7, group: 'turb', name: 'Сепараторы-пароперегреватели (4 × СПП-1200)', code: 'KKS LCS · поз. 46 [Р2] · LCT50BB001 · LCS50AP001', short: '4 × СПП-1200',
        purpose: 'Четыре вертикальных двухступенчатых жалюзийных аппарата (высота 21 м, масса 155 т каждый): осушают влажный пар после ЦВД (16,88 % → 0,2 %) и перегревают до 260 °C перед ЦНД.',
        pin: [420, 96], faceplate: 'turbine',
        state: () => ((S().electricalPowerMW || 0) > 50 ? ok('Осушка и перегрев пара (260 °C)') : idle('Малый расход / ожидание')),
        params: () => [
          ['Давление после СПП', '0,467', 'МПа (260 °C, [ТЦ] с. 24)'],
          ['Отвод сепарата', 'LCT50BB001', '3 × КсВА 650-135-6'],
          ['Гидротурбонасос КС-II', 'LCS50AP001', 'КГТН-415-305А → за ПВД-6']
        ]
      },
      {
        n: 8, group: 'turb', name: 'Цилиндры низкого давления (2ЦНД + ЦВД + 2ЦНД)', code: 'К-1200-6,8/50 · поз. 45 [Р2] · длина 52,3 м [ARIS]', short: '4 × ЦНД',
        purpose: 'Четыре двухпоточных цилиндра низкого давления с рабочими лопатками последних ступеней 1200 мм (титан). Из отборов ЦНД пар подаётся на ПНД-1…4 и деаэратор; отработавший пар поступает в 4 конденсатора.',
        pin: [600, 134], faceplate: 'turbine',
        state: () => ((S().electricalPowerMW || 0) > 50 ? ok('Работа под нагрузкой') : idle('Холостой ход / останов')),
        params: () => [
          ['Компоновка турбины', '2ЦНД + ЦВД + 2ЦНД', '4 двухпоточных ЦНД'],
          ['Последняя ступень', '1200 мм, Ti', '([Р2] табл. 2.3.2)'],
          ['Обороты ротора', int(S().turbineRpm), 'об/мин']
        ]
      },
      {
        n: 9, group: 'turb', name: 'Турбогенератор ТЗВ-1200-2, ТСН и ОРУ', code: 'поз. 47, 50 [Р2] · Nгар 1194 МВт · MKF · 2×80 МВА', short: 'ТЗВ-1200-2 / ОРУ',
        purpose: 'Синхронный турбогенератор с полным водяным охлаждением (система MKF). Выдаёт электроэнергию через блочный трансформатор на шины ОРУ (поз. 50), а через два трансформатора СН 2×80 МВА питает собственные нужды блока.',
        pin: [935, 134], faceplate: 'generator',
        state: () => (S().acPower === false ? danger('Обесточивание (ОРУ отключено)') : (S().electricalPowerMW || 0) > 50 ? ok(`Генерация ${int(S().electricalPowerMW)} МВт`) : idle('Синхронизация / СН')),
        params: () => [
          ['Электрическая мощность (Nэ)', fx(S().electricalPowerMW, 1), 'МВт (гар. 1194 МВт)'],
          ['Частота сети ОРУ', S().acPower === false ? '0,00' : fx(S().gridFreqHz ?? 50, 2), 'Гц (не зависит от блока)'],
          ['Выключатель ТГ', S().generatorConnected ? 'включён (синхр.)' : 'отключён', ''],
          ['Собственные нужды', S().acPower === false ? 'потеряны (ДГ)' : 'от сети / ТСН 2×80 МВА', '']
        ]
      },
      {
        n: 10, group: 'cond', name: 'Конденсаторы турбины (4 × 1200КП-95000)', code: 'KKS MAG · поз. 42 [Р2] · Pконд 4,9 кПа · 150 000 т/ч PAB', short: 'Конденсаторы 1200КП',
        purpose: 'Четыре одноходовых двухпоточных конденсатора подвального типа (по числу ЦНД). Охлаждаются циркуляционной водой PAB (150 000 т/ч при расчётной 21,5 °C), конденсируют пар турбины и сбросы БРУ-К.',
        pin: [722, 316], faceplate: 'condenser',
        crossLink: { sub: 'cooling', n: 4, label: '↗ Перейти в 3-й контур (водоводы PAB)' },
        state: () => (S().acPower === false ? warn('Без циркнасосов PAB') : ok('Вакуум 4,9 кПа (норма)')),
        params: () => [
          ['Давление в конденсаторе', S().acPower === false ? 'рост Pк' : '4,9', 'кПа (среднее, [Р2])'],
          ['Расход охлажд. воды PAB', S().acPower === false ? '0' : '150 000', 'т/ч (21,5 °C расч.)'],
          ['Отвод теплоты (Q₃к, ◇)', fx(Math.max(0, (S().thermalPowerMW || 0) - (S().electricalPowerMW || 0)), 0), 'МВт (к градирне)']
        ]
      },
      {
        n: 11, group: 'cond', name: 'Вакуумирование конденсатора и КПУ (ВКВН)', code: 'KKS MAJ · 3 × ZLR-N 953 / SHR22500 · 2 × ВР 140-15-14-Л90', short: 'Вакуумнасосы MAJ',
        purpose: 'Три водокольцевых вакуумных насоса (давление всаса 3,38 кПа абс., двигатель 132 кВт) откачивают паровоздушную смесь из конденсаторов; два вентилятора КПУ ВР 140-15-14-Л90 отсасывают смесь из уплотнений турбины.',
        pin: [824, 304], faceplate: 'condenser',
        state: () => (S().acPower === false ? danger('Остановлены (обесточ.)') : ok('Поддержание вакуума')),
        params: () => [
          ['ВКВН (3 шт.)', 'ZLR-N 953 / SHR22500', '3,38 кПа абс. ([Р2, ТЦ])'],
          ['Вентилятор КПУ (2 шт.)', 'ВР 140-15-14-Л90', '12 000 м³/ч ([ТЦ] с. 45)'],
          ['Статус', S().acPower === false ? 'отключены' : 'в работе', '']
        ]
      },
      {
        n: 12, group: 'cond', name: 'Конденсатные насосы 1-й ступени (КЭН-I)', code: '1LCA · поз. 38 [Р2] · 3 × КЭНА 2000-100 · отм. −5 м', short: 'КЭН-I (3×2000)',
        purpose: 'Три вертикальных центробежных насоса (2 в работе + 1 резерв; подача 2000 м³/ч, напор 100 м, 800 кВт, 985 об/мин): откачивают основной конденсат через КПУ и БОУ в ПНД-1 и ПНД-2.',
        pin: [792, 412], faceplate: 'condenser',
        state: () => (S().acPower === false ? danger('Остановлены') : (S().feedwaterFlowPct || 0) > 1 ? ok('2 в работе + 1 резерв') : idle('Рециркуляция / ожидание')),
        params: () => [
          ['Модель / конфигурация', '3 × КЭНА 2000-100', '2 в работе + 1 резерв'],
          ['Подача / Напор', '2000 / 100', 'м³/ч / м (800 кВт)'],
          ['Отметка установки', '−5,0', 'м в приямке 10UMA ([ТЦ])']
        ]
      },
      {
        n: 13, group: 'cond', name: 'Блочная обессоливающая установка (БОУ)', code: 'поз. 41 [Р2] · между КЭН-I и ПНД-1', short: 'БОУ',
        purpose: 'Глубокое ионообменное обессоливание 100 % потока основного конденсата после КЭН-I и КПУ для поддержания норм водно-химического режима второго контура и защиты трубчатки ПГ.',
        pin: [885, 392], faceplate: 'condenser',
        state: () => ((S().feedwaterFlowPct || 0) > 1 && S().acPower !== false ? ok('Фильтрация конденсата') : idle('Ожидание / байпас')),
        params: () => [
          ['Место в схеме', 'КЭН-I → КПУ → БОУ → ПНД-1', '100 % потока'],
          ['Состояние тракта', (S().feedwaterFlowPct || 0) > 1 && S().acPower !== false ? 'в работе' : 'нет протока', '']
        ]
      },
      {
        n: 14, group: 'cond', name: 'Подогреватели низкого давления (ПНД-1…4)', code: 'KKS LCC · поз. 37 [Р2] · ПНД-1..2 до КЭН-II, ПНД-3..4 после', short: 'ПНД-1…4 (LCC)',
        purpose: 'Четыре ступени подогрева конденсата паром из отборов ЦНД: ПНД-1 (встроены в конденсатор), ПНД-2 (смешивающий, отм. +7,8 м, перелив в конденсатор через гидрозатвор 10 м), ПНД-3 и ПНД-4 (поверхностные, отм. 0 м).',
        pin: [962, 480], faceplate: 'condenser',
        state: () => ((S().electricalPowerMW || 0) > 50 ? ok('Регенеративный подогрев') : idle('Без отборов пара')),
        params: () => [
          ['1-я группа (до КЭН-II)', 'ПНД-1 + ПНД-2', 'смешивающий ПНД-2 на +7,8 м'],
          ['2-я группа (до Д)', 'ПНД-3 + ПНД-4', 'U/П-образные трубки, 0 м'],
          ['Защита уровня', 'клапаны и перелив', 'гидрозатвор 10 м ([ТЦ] с. 51)']
        ]
      },
      {
        n: 15, group: 'cond', name: 'Конденсатные насосы 2-й ступени (КЭН-II)', code: '1LCA · поз. 39 [Р2] · 3 × КЭНА 2245-220 · отм. −5 м', short: 'КЭН-II (3×2245)',
        purpose: 'Три насоса (подача 2245 м³/ч, напор 220 м, 2000 кВт, 1485 об/мин): забирают конденсат из ПНД-2 и подают через ПНД-3, 4 в деаэратор LAA; питают впрыски БРУ-К и гидроприводы защитных клапанов ПВД.',
        pin: [722, 534], faceplate: 'condenser',
        state: () => (S().acPower === false ? danger('Остановлены') : (S().feedwaterFlowPct || 0) > 1 ? ok('Подача в деаэратор') : idle('Рециркуляция в ПНД-2')),
        params: () => [
          ['Модель / мощность', '3 × КЭНА 2245-220', '2000 кВт, 1485 об/мин'],
          ['Подача / Напор', '2245 / 220', 'м³/ч / м ([ТЦ] с. 33)'],
          ['Регулирование уровня Д', 'клапаны 30 + 70 + 70%', '10LCA71..74AA001 → Д']
        ]
      },
      {
        n: 16, group: 'feed', name: 'Деаэратор 2-го контура (повышенного давления)', code: 'KKS LAA · поз. 35 [Р2] · 0,871 МПа · 6300 т/ч', short: 'Деаэратор LAA',
        purpose: 'Четыре деаэраторные колонки на аккумуляторном баке: термическая дегазация кислорода и CO₂ и создание кавитационного подпора на всасе ПЭН. При 55–100 % Nэ работает на скользящем давлении 0,871…0,42 МПа; ниже 55 % — от БРУ-Д на 0,69 МПа.',
        pin: [490, 386], faceplate: 'sg',
        state: () => (S().acPower === false ? warn('Запас воды (200 т/ч LCP)') : (S().electricalPowerMW || 0) > 650 ? ok('Скользящее P ~0,87 МПа') : ok('Питание БРУ-Д 0,69 МПа')),
        params: () => [
          ['Номинал P / G ([Р2])', '0,871 МПа / 6300 т/ч', 'экспл. предел 0,99 МПа абс.'],
          ['Режим питания паром', (S().electricalPowerMW || 0) > 650 ? 'отбор турбины' : 'БРУ-Д (0,69 МПа)', '[ТЦ] с. 57–58'],
          ['Подвод из ПНД-4', '4 × Ду 400 (LCA71..74)', '']
        ]
      },
      {
        n: 17, group: 'feed', name: 'Питательные электронасосы (5 ПЭН + 2 ВПЭН)', code: 'KKS LAB · поз. 48, 49 [Р2] · 5 × ПЭА 1840-80 · 2 × ВПЭН', short: '5 ПЭН + 2 ВПЭН',
        purpose: 'Пять основных электронасосов ПЭА 1840-80 (1840–2050 м³/ч, 6300 кВт, 3000 об/мин, Pмакс 11,77 МПа) и два вспомогательных ВПЭН (250 т/ч, 680 кВт) для пуска и расхолаживания. Поддерживают уровень 2,70 м в ПГ-1…4 через РУПГ.',
        pin: [366, 534], faceplate: 'sg',
        state: () => (S().acPower === false ? danger('Нет питания 10 кВ') : (S().feedwaterFlowPct || 0) < 10 ? danger('Подача < 10 %') : (S().feedwaterFlowPct || 0) < 50 ? warn('Пониженная подача') : ok(`Подача ${fx(S().feedwaterFlowPct, 0)} %`)),
        params: () => [
          ['Подача ПЭН (Gпв)', fx(S().feedwaterFlowPct, 0), '% (4 ПЭН в работе, 1 рез.)'],
          ['ПЭА 1840-80 (5 шт.)', '6300 кВт · 11,77 МПа', 'Q 2050 м³/ч, H 850 м ([ТЦ])'],
          ['ВПЭН (2 шт., пуск)', '250 т/ч · 680 кВт', '[ТЦ] с. 71']
        ]
      },
      {
        n: 18, group: 'feed', name: 'Подогреватели высокого давления (ПВД-5 и ПВД-6)', code: 'KKS LAD · поз. 36 [Р2] · 2 нитки × 3093,4 т/ч · 225 ± 5 °C', short: 'ПВД-5, ПВД-6 (LAD)',
        purpose: 'Две нитки ПВД (ступени ПВД-5 и ПВД-6, расчётное давление 120 кгс/см²) догревают питательную воду перед ПГ до 225 ± 5 °C за счёт отборов пара ЦВД. При росте уровня нитка автоматически отсекается быстродействующим клапаном на байпас Ду 600.',
        pin: [213, 394], faceplate: 'sg',
        crossLink: { sub: 'cross', n: 2, label: '↗ Перейти к ПГВ-1000МКП в разрезе ГО' },
        state: () => ((S().feedwaterFlowPct || 0) > 1 && S().acPower !== false ? ok('Подогрев до 225 °C') : idle('Низкая нагрузка / байпас')),
        params: () => [
          ['Темп. пит. воды (ном.)', (S().electricalPowerMW || 0) > 300 ? '225 ± 5' : '≥ 164', '°C (вход ПВД-5 173,1 °C)'],
          ['Расход по нитке', '3093,4', 'т/ч (Pраб 99,4 / 98,5 кгс/см²)'],
          ['Уровень в ПГ-1 / ПГ-2', `${fx((S().loops?.[0]?.sgLevelM), 2)} / ${fx((S().loops?.[1]?.sgLevelM), 2)}`, 'м (номинал 2,70)']
        ]
      }
    ];

    const edges = [
      { a: 1, b: 2, keys: ['msIn'], name: 'Паропроводы свежего пара 1LBA (4×Ду600)' },
      { a: 1, b: 3, keys: ['bruA'], name: 'Отводы перед БЗОК к ИПУ ПГ и БРУ-А' },
      { a: 2, b: 4, keys: ['msMid'], name: 'Магистрали Ду800 через паровые перемычки к СРК' },
      { a: 2, b: 5, keys: ['bruK'], name: 'Подвод от перемычек главных паропроводов к БРУ-К' },
      { a: 5, b: 10, keys: ['bruK'], name: 'Сброс редуцированного пара БРУ-К в конденсатор' },
      { a: 4, b: 6, keys: ['msToCvd'], name: 'Подвод свежего пара в ЦВД К-1200-6,8/50' },
      { a: 6, b: 7, keys: ['cvdToSpp'], name: 'Влажный пар после ЦВД (16,88 %, 0,48 МПа) в СПП-1200' },
      { a: 7, b: 8, keys: ['sppToCnd'], name: 'Перегретый пар (260 °C, 0,467 МПа) в 4 ЦНД' },
      { a: 6, b: 18, keys: ['extHigh'], name: 'Отборы пара ЦВД на ПВД-6 и ПВД-5 (и II ст. СПП)' },
      { a: 7, b: 16, keys: ['sppDrain'], name: 'Сепарат LCT и резервный слив КГП СПП в деаэратор' },
      { a: 8, b: 9, keys: ['shaft'], name: 'Передача крутящего момента ротором на ТЗВ-1200-2 (3000 об/мин)', both: true },
      { a: 8, b: 10, keys: ['exhaust'], name: 'Выхлоп отработавшего пара ЦНД в 4 конденсатора' },
      { a: 8, b: 14, keys: ['extLow'], name: 'Отборы пара ЦНД на регенерацию низкого давления ПНД-1…4' },
      { a: 10, b: 11, keys: ['vac'], name: 'Отсос паровоздушной смеси на ВКВН (3×SHR22500)' },
      { a: 10, b: 12, keys: ['cond1'], name: 'Всасывающий коллектор КЭН-I из конденсатосборников', loop: true },
      { a: 12, b: 13, keys: ['cond1'], name: 'Подача основного конденсата после КЭН-I и КПУ на БОУ', loop: true },
      { a: 13, b: 14, keys: ['cond1'], name: 'Очищенный конденсат в ПНД-1 и ПНД-2', loop: true },
      { a: 14, b: 15, keys: ['cond2'], name: 'Забор конденсата из ПНД-2 насосами КЭН-II', loop: true },
      { a: 15, b: 14, keys: ['cond2'], name: 'Подача КЭН-II через ПНД-3 и ПНД-4', loop: true },
      { a: 14, b: 16, keys: ['toDeaer'], name: 'Коллектор Ду800 (4×Ду400 LCA71..74) в деаэратор LAA', loop: true },
      { a: 16, b: 17, keys: ['suctPen'], name: 'Подпорный всасывающий коллектор от аккумуляторного бака к ПЭН', loop: true },
      { a: 17, b: 18, keys: ['feedH'], name: 'Напор питательных насосов через 2 нитки ПВД-5, 6', loop: true },
      { a: 18, b: 'ПГ-1…4 (1-й блок ГО)', keys: ['feedOut'], name: 'Питательная вода (225 °C) в ПГВ-1000МКП' }
    ];

    function buildSvg() {
      const b = makeSvgBuilder('tb');
      b.push(`<svg xmlns="${SVG_NS}" class="ctn-svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Машинный зал и 2-й контур В-491">`);
      b.push(b.defs());
      b.push('<clipPath id="tbCondClip"><rect x="492" y="302" width="218" height="72" rx="6"/></clipPath>');
      b.push('<clipPath id="tbDeaerClip"><rect x="424" y="408" width="136" height="36" rx="16"/></clipPath>');

      // Грунт, здание 10UMA и паровая камера 10UJE
      b.push('<rect class="ctn-ground" x="0" y="566" width="1200" height="154"/>');
      b.push('<line class="ctn-grade" x1="0" y1="566" x2="1200" y2="566"/>');
      b.push('<rect class="ctn-aux" x="148" y="42" width="996" height="510" rx="5"/>');
      b.push('<rect x="152" y="46" width="988" height="502" rx="3" fill="#FFFFFF"/>');
      b.push('<rect class="ctn-aux" x="64" y="138" width="84" height="196" rx="3"/>');
      b.push('<rect class="ctn-basemat" x="140" y="552" width="1012" height="14" fill="url(#tbConcrete)"/>');
      // Межэтажные отметки 10UMA
      b.push('<line x1="152" y1="264" x2="1140" y2="264" stroke="#CBD5E1" stroke-width="1.2" stroke-dasharray="6 4"/>');
      b.push('<line x1="152" y1="398" x2="1140" y2="398" stroke="#CBD5E1" stroke-width="1.2" stroke-dasharray="6 4"/>');
      b.push('<line x1="152" y1="494" x2="1140" y2="494" stroke="#CBD5E1" stroke-width="1.2" stroke-dasharray="6 4"/>');
      b.label(1134, 60, 'Машинный зал (10 UMA)', 'end', 'ctn-tiny ctn-strong');
      b.label(1134, 258, 'отм. +14,3 м', 'end', 'ctn-tiny');
      b.label(1134, 392, 'отм. +7,8 м', 'end', 'ctn-tiny');
      b.label(1134, 488, 'отм. 0,0 м', 'end', 'ctn-tiny');
      b.label(1134, 545, 'подвал −5,0 м', 'end', 'ctn-tiny');
      b.label(106, 154, '10 UJE', 'middle', 'ctn-tiny ctn-strong');

      // --- Трубопроводы пара и воды (ГОСТ 14202-69) ---
      b.pipe([[14, 216], [84, 216]], 'steam', { sys: 'steam', key: 'msIn', flow: 'tbSteam' });
      b.push('<polygon class="ctn-arrow-steam ctn-edge-stub" points="32,216 20,210 20,222"/>');
      b.label(8, 204, 'Пар от ПГ', 'start', 'ctn-tiny ctn-edge-stub');

      b.pipe([[84, 216], [218, 216]], 'steam', { sys: 'steam', key: 'msMid', flow: 'tbSteam' });
      b.pipe([[114, 216], [114, 108]], 'steam', { sys: 'steam', key: 'bruA', flow: 'tbBruA', thin: true });
      b.push('<path class="ctn-steam-out" d="M108,92 q6,-10 0,-20 M120,92 q6,-10 0,-20"/>');
      b.pipe([[196, 216], [196, 326], [492, 326]], 'steam', { sys: 'steam', key: 'bruK', flow: 'tbBruK', thin: true });
      b.pipe([[218, 216], [266, 216]], 'steam', { sys: 'steam', key: 'msToCvd', flow: 'tbSteam' });

      // Перегрев: ЦВД -> СПП -> 4 ЦНД -> Конденсатор
      b.pipe([[338, 232], [338, 250], [396, 250], [396, 230]], 'steam', { sys: 'turb', key: 'cvdToSpp', flow: 'tbSteam' });
      b.pipe([[444, 162], [472, 162], [472, 188], [496, 188]], 'steam', { sys: 'turb', key: 'sppToCnd', flow: 'tbSteam' });
      b.pipe([[545, 240], [545, 300]], 'steam', { sys: 'cond', key: 'exhaust', flow: 'tbExhaust', halo: false });
      b.pipe([[655, 240], [655, 300]], 'steam', { sys: 'cond', key: 'exhaust', flow: 'tbExhaust', halo: false });

      // Отборы пара на ПВД, ПНД и слив СПП
      b.pipe([[308, 236], [308, 368], [213, 368], [213, 416]], 'steam', { sys: 'feed', key: 'extHigh', flow: 'tbExt', thin: true });
      b.pipe([[420, 238], [420, 386], [490, 386], [490, 406]], 'water', { sys: 'feed', key: 'sppDrain', flow: 'tbCond', thin: true });
      b.pipe([[600, 242], [600, 286], [900, 286], [900, 470]], 'steam', { sys: 'cond', key: 'extLow', flow: 'tbExt', thin: true });

      // Отсос ВКВН
      b.pipe([[710, 342], [774, 342]], 'air', { sys: 'cond', key: 'vac', flow: 'tbVac', thin: true });

      // Основной конденсат: Конденсатор -> КЭН-I -> БОУ -> ПНД-1..2 -> КЭН-II -> ПНД-3..4 -> Деаэратор
      b.pipe([[690, 374], [690, 434], [846, 434]], 'water', { sys: 'cond', key: 'cond1', flow: 'tbCond' });
      b.pipe([[924, 434], [954, 434], [954, 504], [730, 504]], 'water', { sys: 'cond', key: 'cond1', flow: 'tbCond' });
      b.pipe([[730, 504], [620, 504], [620, 522], [860, 522], [860, 488]], 'water', { sys: 'cond', key: 'cond2', flow: 'tbCond' });
      b.pipe([[828, 488], [580, 488], [580, 426], [560, 426]], 'water', { sys: 'feed', key: 'toDeaer', flow: 'tbCond' });

      // Питательная вода: Деаэратор -> ПЭН -> ПВД -> ПГ
      b.pipe([[440, 444], [440, 508], [290, 508], [290, 440], [270, 440]], 'water', { sys: 'feed', key: 'suctPen', flow: 'tbFeed' });
      b.pipe([[345, 508], [290, 508]], 'water', { sys: 'feed', key: 'feedH', flow: 'tbFeed' });
      b.pipe([[156, 416], [14, 416]], 'water', { sys: 'feed', key: 'feedOut', flow: 'tbFeed' });
      b.push('<polygon class="ctn-arrow-feed ctn-edge-stub" points="16,416 28,410 28,422"/>');
      b.label(14, 404, 'Пит. вода к ПГ', 'start', 'ctn-tiny ctn-edge-stub');

      // 3-й контур (вывод к градирне PAB вниз на x = 530 / 650 — прямо к слоту градирни на Overview!)
      b.pipe([[530, 706], [530, 374]], 'water', { sys: 'cond', key: 'pab', flow: 'tbPab' });
      b.pipe([[650, 374], [650, 706]], 'water', { sys: 'cond', key: 'pab', flow: 'tbPab' });
      b.push('<polygon class="ctn-arrow-feed ctn-edge-stub" points="530,680 524,692 536,692"/>');
      b.label(518, 692, 'PAB от градирни', 'end', 'ctn-tiny ctn-edge-stub');
      b.push('<polygon class="ctn-arrow-feed ctn-edge-stub" points="650,700 644,688 656,688"/>');
      b.label(662, 692, 'PAB на градирню', 'start', 'ctn-tiny ctn-edge-stub');

      // Вал турбоагрегата (только в проёмах между цилиндрами, не перечёркивая текст) и выдача мощности
      b.push('<line x1="242" y1="200" x2="266" y2="200" stroke="#1E293B" stroke-width="5" stroke-linecap="butt"/>');
      b.push('<line x1="350" y1="200" x2="492" y2="200" stroke="#1E293B" stroke-width="5" stroke-linecap="butt"/>');
      b.push('<line x1="590" y1="200" x2="610" y2="200" stroke="#1E293B" stroke-width="5" stroke-linecap="butt"/>');
      b.push('<line x1="708" y1="200" x2="767" y2="200" stroke="#1E293B" stroke-width="5" stroke-linecap="butt"/>');
      b.pipe([[824, 200], [912, 200]], 'water', { extraCls: 'svbu-line-elec', sys: 'turb', key: 'shaft', halo: false });
      b.pipe([[960, 200], [1065, 200]], 'water', { extraCls: 'svbu-line-elec', sys: 'turb', key: 'shaft', halo: false });

      // --- 18 КЛИКАБЕЛЬНЫХ ПОЗИЦИЙ ---
      b.component(1, '<rect class="ctn-equip" x="56" y="206" width="16" height="20" rx="2"/><rect class="ctn-hit" x="14" y="198" width="60" height="36"/>');
      b.component(2, `${b.valve(84, 216, false, 'tbValBzok')}<rect class="ctn-hit" x="68" y="200" width="32" height="32"/>`);
      b.component(3, `${b.valve(114, 152, true, 'tbValIpu')}${b.valve(114, 122, true, 'tbValBruA')}<rect class="ctn-hit" x="96" y="102" width="38" height="72"/>`);
      b.component(4, `<rect class="ctn-equip" x="206" y="200" width="24" height="32" rx="3"/>${b.valve(218, 216, false, 'tbValSrk')}<rect class="ctn-hit" x="200" y="194" width="36" height="44"/>`);
      b.component(5, `${b.valve(196, 294, true, 'tbValBruK')}<rect class="ctn-hit" x="178" y="274" width="36" height="40"/>`);
      b.component(6, '<polygon class="ctn-equip" points="266,174 350,162 350,238 266,226"/><rect class="ctn-hit" x="260" y="156" width="96" height="88"/>');
      b.component(7, '<rect class="ctn-equip" x="382" y="114" width="76" height="128" rx="6"/><path class="ctn-coil" d="M394,142 q12,-10 24,0 t24,0 M394,174 q12,-10 24,0 t24,0"/><line x1="386" y1="206" x2="454" y2="206" stroke="#64748B" stroke-width="1.4" stroke-dasharray="4 3"/>');
      b.component(8, '<polygon class="ctn-equip" points="492,162 590,148 590,252 492,238"/><polygon class="ctn-equip" points="610,148 708,162 708,238 610,252"/><rect class="ctn-hit" x="488" y="144" width="224" height="114"/>');
      b.component(9, `<circle class="ctn-equip" cx="795" cy="200" r="28"/><text class="ctn-name" x="795" y="205" text-anchor="middle">ТГ</text>
        <circle class="ctn-equip" cx="922" cy="200" r="14"/><circle class="ctn-equip" cx="944" cy="200" r="14"/>
        <line x1="1065" y1="162" x2="1065" y2="238" stroke="#1E293B" stroke-width="4.5"/><rect class="ctn-hit" x="760" y="160" width="330" height="86"/>`);
      b.component(10, `<rect class="ctn-equip" x="492" y="300" width="218" height="74" rx="6"/>
        ${b.level('tbCondLvl', 494, 302, 214, 70, 0.34, 'tbWaterHatch', 'tbCondClip')}
        <line class="ctn-bundle" x1="512" y1="326" x2="690" y2="326"/><line class="ctn-bundle" x1="512" y1="336" x2="690" y2="336"/>
        <rect class="ctn-outline" x="492" y="300" width="218" height="74" rx="6"/>`);
      b.component(11, `<rect class="ctn-equip" x="774" y="324" width="66" height="36" rx="4"/><g id="tbPumpVac">${b.pump(807, 342, 12, 'right')}</g><rect class="ctn-hit" x="770" y="320" width="74" height="44"/>`);
      b.component(12, `<g id="tbPumpKen1">${b.pump(758, 434, 16, 'right')}</g><rect class="ctn-hit" x="738" y="414" width="40" height="40"/>`);
      b.component(13, '<rect class="ctn-equip" x="846" y="408" width="78" height="44" rx="5"/><line class="ctn-filter" x1="854" y1="422" x2="916" y2="422"/><line class="ctn-filter" x1="854" y1="436" x2="916" y2="436"/>');
      b.component(14, '<rect class="ctn-equip" x="830" y="468" width="46" height="36" rx="4"/><rect class="ctn-equip" x="892" y="468" width="46" height="36" rx="4"/><rect class="ctn-hit" x="824" y="464" width="120" height="46"/>');
      b.component(15, `<g id="tbPumpKen2">${b.pump(722, 504, 16, 'left')}</g><rect class="ctn-hit" x="702" y="484" width="40" height="40"/>`);
      b.component(16, `<rect class="ctn-equip" x="424" y="408" width="136" height="36" rx="16"/>
        ${b.level('tbDeaerLvl', 426, 410, 132, 32, 0.58, 'tbWaterHatch', 'tbDeaerClip')}
        <rect class="ctn-outline" x="424" y="408" width="136" height="36" rx="16"/>
        <rect class="ctn-equip" x="442" y="388" width="14" height="22" rx="2"/><rect class="ctn-equip" x="470" y="388" width="14" height="22" rx="2"/>
        <rect class="ctn-equip" x="498" y="388" width="14" height="22" rx="2"/><rect class="ctn-equip" x="526" y="388" width="14" height="22" rx="2"/>`);
      b.component(17, `<g id="tbPumpPen">${b.pump(366, 508, 17, 'left')}</g><g id="tbPumpVpen">${b.pump(406, 508, 12, 'left')}</g><rect class="ctn-hit" x="344" y="486" width="80" height="44"/>`);
      b.component(18, '<rect class="ctn-equip" x="218" y="412" width="52" height="58" rx="6"/><rect class="ctn-equip" x="156" y="412" width="52" height="58" rx="6"/><rect class="ctn-hit" x="150" y="406" width="126" height="68"/>');

      // Подписи и живые значения
      b.label(308, 204, 'ЦВД', 'middle', 'ctn-name');
      b.label(420, 218, '4×СПП', 'middle', 'ctn-small');
      b.label(600, 204, '2ЦНД + 2ЦНД', 'middle', 'ctn-name');
      b.label(795, 242, 'ТЗВ-1200-2', 'middle', 'ctn-small');
      b.label(1065, 152, 'ОРУ', 'middle', 'ctn-name');
      b.label(995, 224, '1200 МВт', 'middle', 'ctn-small ctn-strong', 'tbElecVal');
      b.label(600, 322, '4 × 1200КП-95000', 'middle', 'ctn-small');
      b.label(600, 344, 'Pк 4,9 кПа', 'middle', 'ctn-tiny', 'tbCondVal');
      b.label(807, 372, 'ВКВН', 'middle', 'ctn-tiny');
      b.label(758, 470, 'КЭН-I', 'middle', 'ctn-tiny');
      b.label(885, 434, 'БОУ', 'middle', 'ctn-small');
      b.label(884, 490, 'ПНД-1…4', 'middle', 'ctn-tiny');
      b.label(722, 480, 'КЭН-II', 'middle', 'ctn-tiny');
      b.label(492, 431, 'Деаэратор 0,871 МПа', 'middle', 'ctn-tiny');
      b.label(384, 540, '5 ПЭН + 2 ВПЭН', 'middle', 'ctn-tiny');
      b.label(244, 444, 'ПВД-5', 'middle', 'ctn-tiny');
      b.label(182, 444, 'ПВД-6', 'middle', 'ctn-tiny');
      b.label(122, 184, 'ИПУ/БРУ-А', 'start', 'ctn-tiny');
      b.label(218, 192, 'СРК', 'middle', 'ctn-tiny');
      b.label(214, 300, 'БРУ-К', 'start', 'ctn-tiny');
      b.label(84, 200, 'БЗОК', 'middle', 'ctn-tiny');

      b.push(b.legendBox(912, 586));

      b.push('<g id="tbPins">');
      items.forEach((it) => {
        b.push(`<g class="ctn-pin" data-n="${it.n}" transform="translate(${it.pin[0]},${it.pin[1]})">
          <circle class="ctn-pin-hit" r="18" cx="0" cy="0"/><circle r="10.5"/><text y="4" text-anchor="middle">${it.n}</text></g>`);
      });
      b.push('</g></svg>');
      return b.parts.join('');
    }

    function refreshSvg(svg, h, s) {
      const pwr = s.thermalPowerMW || 0;
      const ac = s.acPower !== false;
      const steamOn = (s.turbineValvePct || 0) > 1 && pwr > 25;
      const condFlow = ac && (s.feedwaterFlowPct || 0) > 1;
      const feedFlow = ac && (s.feedwaterFlowPct || 0) > 1;

      h.setValve('tbValBzok', (s.turbineValvePct || 0) > 1 || pwr > 10);
      h.setValve('tbValIpu', !!(s.ipuSg1Open || s.ipuSg2Open));
      h.setValve('tbValBruA', !!s.bruAOpen);
      h.setValve('tbValSrk', (s.turbineValvePct || 0) > 1);
      h.setValve('tbValBruK', !!s.bruKOpen);

      h.setPump('tbPumpKen1', ac && ((s.feedwaterFlowPct || 0) > 0.5 || steamOn));
      h.setPump('tbPumpKen2', ac && ((s.feedwaterFlowPct || 0) > 0.5 || steamOn));
      h.setPump('tbPumpPen', feedFlow);
      h.setPump('tbPumpVpen', ac && !feedFlow && pwr > 10);
      h.setPump('tbPumpVac', ac);

      h.setFlow('tbSteam', steamOn, Math.max(15, s.turbineValvePct || 15));
      h.setFlow('tbExhaust', steamOn, Math.max(15, s.turbineValvePct || 15));
      h.setFlow('tbBruK', !!s.bruKOpen, 90);
      h.setFlow('tbBruA', !!(s.bruAOpen || s.ipuSg1Open || s.ipuSg2Open), 110);
      h.setFlow('tbExt', (s.electricalPowerMW || 0) > 120, 70);
      h.setFlow('tbVac', ac, 60);
      h.setFlow('tbCond', condFlow, Math.max(20, s.feedwaterFlowPct || 20));
      h.setFlow('tbFeed', feedFlow, Math.max(20, s.feedwaterFlowPct || 20));
      h.setFlow('tbPab', ac, 100);

      h.setLevel('tbCondLvl', ac ? 0.34 : 0.48);
      h.setLevel('tbDeaerLvl', ac ? 0.58 : 0.42);
      h.setText('tbElecVal', ac ? `${int(s.electricalPowerMW || 0)} МВт` : 'Обесточен');
      h.setText('tbCondVal', ac ? 'Pк 4,9 кПа' : 'Нет PAB');
      svg.querySelectorAll('.svbu-line-elec').forEach((elLine) => {
        elLine.classList.toggle('is-dead', !ac);
      });
    }

    return createZoneSchematic({
      id: 'turbine',
      rootId: 'turbineZoneView',
      title: 'Машинный зал и 2-й контур В-491',
      registryTitle: 'Оборудование машзала (2К)',
      registrySub: '18 позиций · [Р2] рис. 2.2.1 и [ТЦ]',
      defaultFaceplate: 'turbine',
      groups,
      items,
      edges,
      buildSvg,
      refreshSvg
    });
  }

  // ==========================================================================
  // 3. ЗОНА 3: 3-Й КОНТУР — ГРАДИРНЯ И ТЕХНИЧЕСКОЕ ВОДОСНАБЖЕНИЕ (11 ПОЗИЦИЙ)
  // ==========================================================================
  function createCoolingZone() {
    const groups = [
      { id: 'circ', title: 'Цирк. охлаждение (градирня PAB)', color: '#0284C7' },
      { id: 'aux3k', title: 'Техвода неответств. потр.', color: '#0D9488' },
      { id: 'safety3k', title: 'Техвода СБ (брызг. бассейн)', color: '#4F46E5' }
    ];

    const ok = (text) => ({ level: 'ok', text });
    const idle = (text) => ({ level: 'idle', text });
    const warn = (text) => ({ level: 'warn', text });
    const danger = (text) => ({ level: 'danger', text });
    const active = (text) => ({ level: 'active', text });

    const q3kMW = () => Math.max(0, (S().thermalPowerMW || 0) - (S().electricalPowerMW || 0));

    const items = [
      {
        n: 1, group: 'circ', name: 'Испарительная башенная градирня', code: 'поз. 40 [Р2] · оборотное охлаждение PAB', short: 'Градирня (поз. 40)',
        purpose: 'Вытяжная испарительная градирня с водораспределителем, оросителем и каплеуловителем: охлаждает циркуляционную воду после 4 конденсаторов 1200КП-95000 (150 000 т/ч) и потребителей машзала в окружающую атмосферу.',
        pin: [1300, 126], faceplate: 'cooling3k',
        state: () => (S().acPower === false ? warn('Без циркуляции PAB') : q3kMW() > 100 ? ok(`Теплоотвод ~${int(q3kMW())} МВт (◇)`) : idle('Минимальный отвод тепла')),
        params: () => [
          ['Отводимая тепловая мощность (◇)', int(q3kMW()), 'МВт (Nт − Nэ)'],
          ['Расчётная T охлажд. воды', '21,5', '°C ([Р2] табл. 2.2.1)'],
          ['Циркуляция PAB', S().acPower === false ? 'остановлена' : 'в работе', '150 000 т/ч']
        ]
      },
      {
        n: 2, group: 'circ', name: 'Водосборный бассейн и подводящий канал', code: '[Р2] с. 6 · закрытые подводящие каналы → насосная станция', short: 'Бассейн и канал',
        purpose: 'Охлаждённая вода собирается в бассейне под градирней и по закрытым подводящим каналам самотёком поступает на всасывающий фронт насосной станции циркуляционных и вспомогательных насосов.',
        pin: [1010, 566], faceplate: 'cooling3k',
        state: () => ok('Уровень бассейна в норме'),
        params: () => [
          ['Температура в бассейне', '21,5', '°C (расчётная, [Р2])'],
          ['Тракт к насосам', 'закрытые каналы', '([Р2] с. 6)'],
          ['Состояние', S().acPower === false ? 'статика' : 'проток к поз. 43 и 33', '']
        ]
      },
      {
        n: 3, group: 'circ', name: 'Насосная станция циркуляционных насосов', code: 'KKS PAB · поз. 43 [Р2] · Σ 150 000 т/ч', short: 'Циркнасосы PAB',
        purpose: 'Подаёт охлаждённую воду из бассейна градирни по напорным водоводам в 4 конденсатора турбины 1200КП-95000. При полном обесточивании циркуляционные насосы теряют питание, вакуум в конденсаторах срывается и БРУ-К блокируется.',
        pin: [782, 386], faceplate: 'cooling3k',
        state: () => (S().acPower === false ? danger('Обесточены (нет PAB)') : ok('Работают · 150 000 т/ч')),
        params: () => [
          ['Расход цирк. воды (Σ)', S().acPower === false ? '0' : '150 000', 'т/ч ([Р2] табл. 2.2.1)'],
          ['Питание агрегатов', S().acPower === false ? 'нет (обесточ.)' : 'СН нормальной экспл.', ''],
          ['Потребитель', '4 × 1200КП-95000', 'в машзале 10UMA']
        ]
      },
      {
        n: 4, group: 'circ', name: 'Водоводы к конденсаторам 1200КП-95000', code: 'PAB ↔ MAG · поз. 42 [Р2] · Tрасч = 21,5 °C', short: 'Водоводы PAB→MAG',
        purpose: 'Напорные и отводящие магистрали, связывающие градирню и циркуляционную насосную со вторым контуром в машинном зале (конденсаторы К-1200-6,8/50).',
        pin: [914, 98], faceplate: 'cooling3k',
        crossLink: { sub: 'turbine', n: 10, label: '↗ Открыть конденсаторы в Машзале' },
        state: () => (S().acPower === false ? warn('Циркуляция прекращена') : ok('Проток на конденсаторы')),
        params: () => [
          ['Давление в конденсаторах', S().acPower === false ? 'срыв вакуума' : '4,9', 'кПа'],
          ['Теплоотвод конденсаторов (◇)', int(q3kMW()), 'МВт'],
          ['Связь', 'Машзал, поз. 10', '4 конденсатора']
        ]
      },
      {
        n: 5, group: 'aux3k', name: 'Насосы техводы неответственных потребителей', code: 'поз. 33 [Р2] · станция потребителей здания турбины', short: 'Насосы неотв. потр.',
        purpose: 'Вспомогательные охлаждающие насосы, подающие воду из подводящего канала градирен к теплообменникам промконтура неответственных потребителей машинного зала ([Р2] с. 6).',
        pin: [680, 274], faceplate: 'cooling3k',
        state: () => (S().acPower === false ? danger('Отключены (обесточ.)') : ok('В работе')),
        params: () => [
          ['Схема водоснабжения', 'от канала градирен', 'поз. 40 → 33 → 44'],
          ['Электропитание', S().acPower === false ? 'потеряно' : 'СН нормальной экспл.', '']
        ]
      },
      {
        n: 6, group: 'aux3k', name: 'Потребители машинного зала (промконтур)', code: 'поз. 44 [Р2] · маслоохладители 3×500 т/ч · MKF · MAJ', short: 'Потребители машзала',
        purpose: 'Вспомогательный промконтур охлаждения неответственных потребителей машзала: 3 маслоохладителя турбины (по 500 т/ч), система водяного охлаждения генератора ТЗВ-1200-2 (MKF), теплообменники ВКВН (MAJ) и компрессоры.',
        pin: [690, 144], faceplate: 'cooling3k',
        state: () => (S().acPower === false ? warn('Без охлаждения СН') : ok('Теплоотвод от маслоохладителей и MKF')),
        params: () => [
          ['Маслоохладители ТГ', '3 × 500 т/ч', '([Р2] табл. 2.2.1)'],
          ['Охлаждение ТЗВ-1200-2', 'MKF (водяное)', 'полное водяное ([Р2])'],
          ['Возврат воды', 'отводящий водовод', 'на градирню поз. 40']
        ]
      },
      {
        n: 7, group: 'safety3k', name: 'Брызгальный бассейн (СБ)', code: 'поз. 34 [Р2] · оборотный конечный поглотитель тепла СБ', short: 'Брызгальный бассейн',
        purpose: 'Конечный поглотитель тепла систем безопасности: 4-канальная оборотная схема охлаждения ответственных потребителей (САОЗ, расхолаживания, СБ) через распыливающие сопла над открытым бассейном.',
        pin: [170, 410], faceplate: 'eccs',
        state: () => (S().eccsPumpsRunning || S().sprinklerActive || S().primaryLeakActive ? active('Активное брызговое охлаждение СБ') : ok('Готовность (запас воды)')),
        params: () => [
          ['Схема (4 канала СБ)', 'оборотная', 'не зависит от градирен 40'],
          ['Режим распыла', S().eccsPumpsRunning || S().sprinklerActive || S().primaryLeakActive ? 'отбор тепла САОЗ/СБ' : 'дежурный проток', ''],
          ['Питание при обесточивании', 'от 4 × ДГ 6300 кВт', 'автономный конечный поглотитель']
        ]
      },
      {
        n: 8, group: 'safety3k', name: 'Насосы техводы ответственных потребителей', code: 'поз. 32 [Р2] · 4 × 2 × 1700 м³/ч · напор 70 м', short: 'Насосы техводы СБ',
        purpose: 'Четыре независимых канала (4×2 насоса по 1700 м³/ч, напор 70 м вод. ст.) забирают воду из брызгального бассейна и прокачивают через теплообменники промконтура ответственных потребителей, с возвратом на разбрызгивание.',
        pin: [390, 404], faceplate: 'eccs',
        state: () => (S().eccsPumpsRunning || S().sprinklerActive ? active('Аварийный теплоотвод 4 канала') : ok('Дежурный проток')),
        params: () => [
          ['Состав насосов ([Р2])', '4 × 2 шт.', 'Q = 1700 м³/ч, H = 70 м'],
          ['Электропитание', 'САЭ 4 канала + ДГ', 'сохраняется при обесточивании'],
          ['Статус', S().eccsPumpsRunning || S().sprinklerActive ? 'нагрузка САОЗ/спринклер' : 'дежурный режим', '']
        ]
      },
      {
        n: 9, group: 'safety3k', name: 'Промконтур ответственных потребителей', code: 'поз. 31 [Р2] · 4 × 3200 / 4 × 360 м³/ч · напор 45 м', short: 'Промконтур СБ',
        purpose: 'Промежуточный замкнутый барьерный контур между потенциально радиоактивной средой теплообменников внутри ГО и технической водой брызгальных бассейнов: 4 насоса осн. (3200 м³/ч) и 4 насоса ВД (360 м³/ч) при напоре 45 м.',
        pin: [405, 224], faceplate: 'eccs',
        state: () => (S().eccsPumpsRunning || S().sprinklerActive ? active('Теплопередача от ТО САОЗ') : ok('Балансный барьер в работе')),
        params: () => [
          ['Насосы промконтура ([Р2])', '4 × 3200 м³/ч', 'напор 45 м вод. ст.'],
          ['Насосы промконтура ВД', '4 × 360 м³/ч', 'напор 45 м вод. ст.'],
          ['Функция барьера', 'исключение выхода РВ', 'в брызгальный бассейн']
        ]
      },
      {
        n: 10, group: 'safety3k', name: 'Связь с теплообменниками САОЗ / JNA (в ГО)', code: 'KKS JNA / JNB10…40 · поз. 10 [Р2] · 4 × 450 м²', short: 'К ТО САОЗ в ГО',
        purpose: 'Отводит тепло от воды рециркуляции САОЗ и спринклера (после приямка ГО) и отводит остаточное тепловыделение при плановом/аварийном расхолаживании JNA (два канала: 84 МВт при 33 °C в промконтуре, [КН] с. 175–177).',
        pin: [124, 142], faceplate: 'eccs',
        crossLink: { sub: 'cross', n: 10, label: '↗ К ТО расхолаживания в разрезе ГО (поз. 10)' },
        state: () => (S().eccsPumpsRunning ? active('Отвод тепла САОЗ / расхолаживания') : idle('Резерв (пуск при САОЗ / расхол.)')),
        params: () => [
          ['Поверхность ТО ([Р2])', '4 × 450', 'м² (внутри здания СБ)'],
          ['Отвод тепла JNA ([КН])', '84 (2 канала)', 'МВт при 33 °C в промконтуре'],
          ['Статус САОЗ', S().eccsPumpsRunning ? 'рециркуляция активна' : 'резерв', '']
        ]
      },
      {
        n: 11, group: 'safety3k', name: 'Аварийное электроснабжение САЭ (ДГ СБ)', code: '4 × 6300 кВт ДГ СБ + 2 × 5000 кВт общест. [Р2]', short: 'Дизель-генераторы САЭ',
        purpose: 'Четыре автономных дизель-генератора каналов систем безопасности мощностью по 6300 кВт и аккумуляторные батареи: при обесточивании питают САОЗ, спринклер, АПЭН, насосы техводы СБ и промконтура.',
        pin: [492, 290], faceplate: 'eccs',
        state: () => (S().acPower === false ? warn('ДГ СБ в работе (питание 4 кан.)') : ok('Горячий резерв')),
        params: () => [
          ['ДГ каналов СБ ([Р2])', '4 × 6300', 'кВт (4 канала САЭ)'],
          ['Общестанционные ДГ', '2 × 5000', 'кВт на два блока'],
          ['Автономность по ЗПА', '≥ 24 / 72', 'ч (СПОТ / проект. решения [Р2])']
        ]
      }
    ];

    const edges = [
      { a: 1, b: 2, keys: ['pool'], name: 'Слив охлаждённой воды из оросителя в водосборный бассейн', loop: true },
      { a: 2, b: 3, keys: ['intake'], name: 'Закрытый подводящий канал к насосной станции циркнасосов', loop: true },
      { a: 3, b: 4, keys: ['pabSup'], name: 'Напорные водоводы PAB (150 000 т/ч, 21,5 °C) в 4 конденсатора', loop: true },
      { a: 4, b: 1, keys: ['pabRet'], name: 'Отводящие водоводы нагретой воды от конденсаторов на градирню', loop: true },
      { a: 2, b: 5, keys: ['auxSup'], name: 'Забор воды из подводящего канала насосами неответственных потребителей' },
      { a: 5, b: 6, keys: ['auxSup'], name: 'Охлаждение маслоохладителей, MKF и промконтура машинного зала' },
      { a: 6, b: 1, keys: ['auxRet'], name: 'Сброс нагретой воды от потребителей машзала на градирню' },
      { a: 7, b: 8, keys: ['sbLoop'], name: 'Забор воды из брызгального бассейна насосами СБ (4×2×1700 м³/ч)', loop: true },
      { a: 8, b: 9, keys: ['sbLoop'], name: 'Охлаждение теплообменников промконтура ответственных потребителей', loop: true },
      { a: 9, b: 7, keys: ['sbRet'], name: 'Возврат нагретой техводы на форсунки брызгального бассейна', loop: true },
      { a: 9, b: 10, keys: ['promGo'], name: 'Подача и возврат промконтура (4×3200 м³/ч) к ТО САОЗ/расхолаживания в ГО', both: true },
      { a: 11, b: 8, keys: ['dgFeed'], name: 'Аварийное питание СБ 4×6300 кВт на насосы техводы' },
      { a: 11, b: 9, keys: ['dgFeed'], name: 'Аварийное питание СБ на насосы промконтура' }
    ];

    function buildSvg() {
      const b = makeSvgBuilder('cl');
      b.push(`<svg xmlns="${SVG_NS}" class="ctn-svg" viewBox="0 0 1440 680" preserveAspectRatio="xMidYMid meet" role="img" aria-label="3-й контур: градирня и техническое водоснабжение В-491">`);
      b.push(b.defs());
      b.push('<clipPath id="clBasinClip"><rect x="1028" y="492" width="332" height="36" rx="2"/></clipPath>');
      b.push('<clipPath id="clSprayClip"><rect x="44" y="454" width="256" height="72" rx="4"/></clipPath>');

      // Грунт и разделение контуров (верх зон опущен до y=64, чтобы не наезжать на заголовок-пилюлю в Overview)
      b.push('<rect class="ctn-ground" x="0" y="528" width="1440" height="152"/>');
      b.push('<line class="ctn-grade" x1="0" y1="528" x2="1440" y2="528"/>');
      b.push('<rect x="18" y="64" width="554" height="452" rx="8" fill="#F8FAFC" stroke="#C6D5DF" stroke-width="1.3" stroke-dasharray="6 4"/>');
      b.push('<rect x="592" y="64" width="830" height="452" rx="8" fill="#F8FAFC" stroke="#C6D5DF" stroke-width="1.3" stroke-dasharray="6 4"/>');
      b.label(32, 86, 'ОБОРОТНОЕ ТЕХВОДОСНАБЖЕНИЕ СБ (4 КАНАЛА)', 'start', 'ctn-tiny ctn-strong');
      b.label(606, 86, 'ЦИРКУЛЯЦИОННОЕ ОХЛАЖДЕНИЕ ТУРБОУСТАНОВКИ (PAB)', 'start', 'ctn-tiny ctn-strong');

      // --- Трубопроводы СБ (левая часть) ---
      b.pipe([[124, 180], [14, 180]], 'water', { sys: 'safety3k', key: 'promGo', flow: 'clSb' });
      b.pipe([[14, 220], [124, 220]], 'water', { sys: 'safety3k', key: 'promGo', flow: 'clSb' });
      b.push('<polygon class="ctn-arrow-feed ctn-edge-stub" points="16,180 28,174 28,186"/>');
      b.label(22, 168, 'Промконтур к ТО САОЗ (ГО)', 'start', 'ctn-tiny ctn-edge-stub');
      b.pipe([[180, 200], [344, 200], [344, 250]], 'water', { sys: 'safety3k', key: 'promGo', flow: 'clSb' });
      b.pipe([[462, 274], [490, 274], [490, 200], [180, 200]], 'water', { sys: 'safety3k', key: 'promGo', flow: 'clSb', thin: true });

      b.pipe([[240, 494], [390, 494], [390, 474]], 'water', { sys: 'safety3k', key: 'sbLoop', flow: 'clSb' });
      b.pipe([[390, 474], [390, 304]], 'water', { sys: 'safety3k', key: 'sbLoop', flow: 'clSb' });
      b.pipe([[344, 290], [290, 290], [290, 396], [170, 396], [170, 434]], 'water', { sys: 'safety3k', key: 'sbRet', flow: 'clSb' });

      // Электроснабжение САЭ -> насосы СБ
      b.pipe([[492, 390], [492, 474], [408, 474]], 'water', { extraCls: 'svbu-line-elec', sys: 'safety3k', key: 'dgFeed', halo: false });
      b.pipe([[492, 320], [492, 274], [462, 274]], 'water', { extraCls: 'svbu-line-elec', sys: 'safety3k', key: 'dgFeed', halo: false });

      // --- Трубопроводы циркуляционного охлаждения (правая часть) ---
      // Подводящий канал (под землёй y=552)
      b.pipe([[1050, 526], [1050, 552], [782, 552], [782, 466]], 'water', { sys: 'circ', key: 'intake', flow: 'clCirc' });
      b.pipe([[1050, 552], [680, 552], [680, 306]], 'water', { sys: 'aux3k', key: 'auxSup', flow: 'clCirc', thin: true });

      // Напорный PAB к конденсаторам: прямо к x = 862, y = 14 (состыковано с машзалом на Overview!)
      b.pipe([[782, 466], [782, 240], [862, 240], [862, 14]], 'water', { sys: 'circ', key: 'pabSup', flow: 'clCirc' });
      b.push('<polygon class="ctn-arrow-feed ctn-edge-stub" points="862,16 856,28 868,28"/>');
      b.label(848, 36, 'К 1200КП-95000 (PAB)', 'end', 'ctn-tiny ctn-edge-stub');

      // Отводящий PAB от конденсаторов: x = 966, y = 14 -> внутрь градирни (y=356)
      b.pipe([[966, 14], [966, 260], [1104, 260], [1104, 356], [1268, 356]], 'water', { sys: 'circ', key: 'pabRet', flow: 'clCirc' });
      b.push('<polygon class="ctn-arrow-feed ctn-edge-stub" points="966,34 960,22 972,22"/>');
      b.label(980, 36, 'От конденсаторов', 'start', 'ctn-tiny ctn-edge-stub');

      // Промконтур неответственных потребителей машзала (33 -> 44 -> градирня)
      b.pipe([[680, 306], [680, 232]], 'water', { sys: 'aux3k', key: 'auxSup', flow: 'clCirc', thin: true });
      b.pipe([[742, 200], [1004, 200], [1004, 260]], 'water', { sys: 'aux3k', key: 'auxRet', flow: 'clCirc', thin: true });

      // --- Позиции СБ (7..11) ---
      b.component(7, `<rect class="ctn-equip" x="42" y="452" width="260" height="76" rx="4"/>
        ${b.level('clSprayPoolLvl', 44, 454, 256, 72, 0.72, 'clCoolHatch', 'clSprayClip')}
        <line x1="76" y1="436" x2="264" y2="436" stroke="#15803D" stroke-width="2.5"/>
        <path class="ctn-nozzle" d="M88,434 l-4,-8 h8 z M128,434 l-4,-8 h8 z M170,434 l-4,-8 h8 z M212,434 l-4,-8 h8 z M252,434 l-4,-8 h8 z"/>
        <g id="clSprayPlumes" class="svbu-spray-plumes">
          <path d="M88,424 c-12,-14 -16,8 -20,24 M88,424 c12,-14 16,8 20,24 M128,424 c-12,-14 -16,8 -20,24 M128,424 c12,-14 16,8 20,24 M170,424 c-12,-14 -16,8 -20,24 M170,424 c12,-14 16,8 20,24 M212,424 c-12,-14 -16,8 -20,24 M212,424 c12,-14 16,8 20,24 M252,424 c-12,-14 -16,8 -20,24 M252,424 c12,-14 16,8 20,24"/>
        </g>
        <rect class="ctn-outline" x="42" y="452" width="260" height="76" rx="4"/>`);

      b.component(8, `<rect class="ctn-equip" x="348" y="424" width="84" height="104" rx="4"/>
        <g id="clPump8">${b.pump(390, 474, 17, 'up')}</g><rect class="ctn-hit" x="342" y="418" width="96" height="112"/>`);

      b.component(9, `<rect class="ctn-equip" x="342" y="246" width="122" height="60" rx="5"/>
        <path class="ctn-coil" d="M352,276 q8,-10 16,0 t16,0 t16,0 t16,0"/>
        <g id="clPump9">${b.pump(438, 276, 13, 'right')}</g><rect class="ctn-hit" x="338" y="240" width="130" height="72"/>`);

      b.component(10, '<rect class="ctn-equip" x="58" y="162" width="132" height="76" rx="5"/><path class="ctn-coil" d="M72,200 q10,-12 20,0 t20,0 t20,0 t20,0 t20,0"/>');

      b.component(11, `<rect class="ctn-equip" x="454" y="316" width="96" height="76" rx="4"/>
        <text class="ctn-name" x="502" y="348" text-anchor="middle">ДГ САЭ</text>
        <text class="ctn-tiny" x="502" y="366" text-anchor="middle">4 × 6300 кВт</text>
        <circle id="clDgDot" cx="536" cy="330" r="6" class="svbu-vver-state is-off"/><rect class="ctn-hit" x="448" y="310" width="108" height="88"/>`);

      // --- Позиции циркуляционного охлаждения (1..6) ---
      b.component(1, `
        <g id="clTowerPlume" class="svbu-tower-plume">
          <path d="M1134,104 C1126,64 1152,42 1178,44 C1194,26 1230,28 1244,48 C1268,46 1280,72 1264,104 Z" fill="#E2E8F0" fill-opacity="0.72" stroke="#CBD5E1" stroke-width="1"/>
          <path d="M1156,96 C1154,72 1184,58 1206,66 C1226,56 1252,70 1244,96" fill="none" stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="4 4"/>
        </g>
        <path class="ctn-equip" d="M1044,504 Q1124,300 1110,104 H1280 Q1266,300 1346,504 Z"/>
        <line x1="1102" y1="322" x2="1288" y2="322" stroke="#64748B" stroke-width="1.4" stroke-dasharray="5 3"/>
        <line x1="1104" y1="356" x2="1286" y2="356" stroke="#15803D" stroke-width="2.4"/>
        <rect x="1082" y="378" width="226" height="24" rx="2" fill="#E8EFF3" stroke="#94A3B8" stroke-width="1.2"/>
        <g id="clTowerDrops" class="svbu-tower-drops">
          <line x1="1106" y1="406" x2="1106" y2="492"/><line x1="1136" y1="406" x2="1136" y2="492"/>
          <line x1="1166" y1="406" x2="1166" y2="492"/><line x1="1196" y1="406" x2="1196" y2="492"/>
          <line x1="1226" y1="406" x2="1226" y2="492"/><line x1="1256" y1="406" x2="1256" y2="492"/>
          <line x1="1286" y1="406" x2="1286" y2="492"/>
        </g>
        <rect class="ctn-hit" x="1040" y="96" width="310" height="414"/>`);

      b.component(2, `<rect class="ctn-equip" x="1026" y="492" width="336" height="36" rx="2"/>
        ${b.level('clBasinLvl', 1028, 494, 332, 32, 0.72, 'clCoolHatch', 'clBasinClip')}
        <rect class="ctn-outline" x="1026" y="492" width="336" height="36" rx="2"/>
        <rect x="772" y="542" width="290" height="20" rx="3" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.6"/>
        <line x1="780" y1="552" x2="1054" y2="552" stroke="#15803D" stroke-width="3"/>
        <rect class="ctn-hit" x="770" y="490" width="594" height="74"/>`);

      b.component(3, `<rect class="ctn-equip" x="732" y="410" width="100" height="118" rx="4"/>
        <g id="clPump3">${b.pump(782, 466, 19, 'up')}</g><rect class="ctn-hit" x="726" y="404" width="112" height="126"/>`);

      b.component(4, '<rect class="ctn-equip" x="844" y="122" width="142" height="66" rx="6"/><line class="ctn-bundle" x1="858" y1="150" x2="972" y2="150"/><line class="ctn-bundle" x1="858" y1="162" x2="972" y2="162"/>');
      b.component(5, `<g id="clPump5">${b.pump(680, 306, 15, 'up')}</g><rect class="ctn-hit" x="660" y="286" width="40" height="40"/>`);
      b.component(6, '<rect class="ctn-equip" x="634" y="164" width="112" height="68" rx="5"/><path class="ctn-coil" d="M648,198 q10,-12 20,0 t20,0 t20,0 t20,0"/>');

      // Подписи и живые величины
      b.label(172, 496, 'Брызгальный бассейн СБ', 'middle', 'ctn-small');
      b.label(390, 444, 'Насосы СБ', 'middle', 'ctn-tiny');
      b.label(390, 514, '4×2×1700 м³/ч', 'middle', 'ctn-tiny');
      b.label(396, 266, 'Промконтур СБ', 'middle', 'ctn-tiny');
      b.label(124, 194, 'Связь с ТО САОЗ', 'middle', 'ctn-small');
      b.label(124, 212, 'и JNA в ГО (поз. 10)', 'middle', 'ctn-tiny');
      b.label(782, 434, 'Циркнасосы PAB', 'middle', 'ctn-tiny');
      b.label(782, 506, '150 000 т/ч', 'middle', 'ctn-tiny');
      b.label(660, 336, 'Неотв. потр.', 'end', 'ctn-tiny');
      b.label(690, 184, 'Потребители машзала', 'middle', 'ctn-tiny');
      b.label(690, 222, 'Маслоохл., MKF', 'middle', 'ctn-tiny');
      b.label(915, 144, 'Мост к 1200КП-95000', 'middle', 'ctn-tiny');
      b.label(915, 178, '21,5 °C расч.', 'middle', 'ctn-tiny');
      b.label(1195, 214, 'Градирня', 'middle', 'ctn-name');
      b.label(1195, 234, 'Qотв ~2000 МВт (◇)', 'middle', 'ctn-small ctn-strong', 'clTowerHeat');
      b.label(1195, 394, 'ороситель', 'middle', 'ctn-tiny');
      b.label(1195, 514, 'Водосборный бассейн', 'middle', 'ctn-tiny');
      b.label(920, 582, 'Закрытый подводящий канал', 'middle', 'ctn-tiny');

      b.push(b.legendBox(28, 548));

      b.push('<g id="clPins">');
      items.forEach((it) => {
        b.push(`<g class="ctn-pin" data-n="${it.n}" transform="translate(${it.pin[0]},${it.pin[1]})">
          <circle class="ctn-pin-hit" r="18" cx="0" cy="0"/><circle r="10.5"/><text y="4" text-anchor="middle">${it.n}</text></g>`);
      });
      b.push('</g></svg>');
      return b.parts.join('');
    }

    function refreshSvg(svg, h, s) {
      const ac = s.acPower !== false;
      const pwr = s.thermalPowerMW || 0;
      const q3k = Math.max(0, pwr - (s.electricalPowerMW || 0));
      const sbActive = Boolean(s.eccsPumpsRunning || s.sprinklerActive || s.primaryLeakActive);

      h.setPump('clPump3', ac);
      h.setPump('clPump5', ac);
      h.setPump('clPump8', sbActive);
      h.setPump('clPump9', sbActive);
      const dgDot = svg.querySelector('#clDgDot');
      if (dgDot) {
        dgDot.classList.toggle('is-on', !ac);
        dgDot.classList.toggle('is-off', ac);
      }

      h.setFlow('clCirc', ac, 100);
      h.setFlow('clSb', sbActive, 100);

      const plume = svg.querySelector('#clTowerPlume');
      if (plume) {
        const op = ac ? clamp(0.18 + (q3k / 2050) * 0.82, 0.18, 1) : 0.1;
        plume.style.opacity = op.toFixed(2);
      }
      const drops = svg.querySelector('#clTowerDrops');
      if (drops) drops.classList.toggle('is-active', ac && S().showParticles !== false);
      const spray = svg.querySelector('#clSprayPlumes');
      if (spray) spray.classList.toggle('is-active', sbActive && S().showParticles !== false);

      h.setText('clTowerHeat', ac ? `Qотв ~${int(q3k)} МВт (◇)` : 'Нет циркуляции');
    }

    return createZoneSchematic({
      id: 'cooling',
      rootId: 'coolingZoneView',
      title: '3-й контур: градирня и техводоснабжение В-491',
      registryTitle: 'Оборудование 3-го контура',
      registrySub: '11 позиций · [Р2] рис. 2.2.1, с. 6',
      defaultFaceplate: 'cooling3k',
      groups,
      items,
      edges,
      buildSvg,
      refreshSvg
    });
  }

  // ==========================================================================
  // 4. КОМПОЗИТОР ЕДИНОГО OVERVIEW (2480 × 1580)
  //    Собирает: Зона 1 (Разрез ГО 30 поз.) + Зона 2 (Машзал 18 поз.) +
  //              Зона 3 (Градирня и 3К 11 поз.) + Баланс + Легенда
  // ==========================================================================
  const OVERVIEW_W = 2480;
  const OVERVIEW_H = 1580;

  // Проценты слотов (выровнены с соединительными трубами с точностью ±0.5 ед.)
  const OVERVIEW_ZONES = [
    {
      id: 'cross',
      badge: '1 · Реакторное отделение (ГО) · 30 поз.',
      hint: 'Нажмите, чтобы открыть полный разрез гермооболочки',
      box: { x: 34, y: 24, w: 1176, h: 706 }
    },
    {
      id: 'turbine',
      badge: '2 · Машинный зал (2-й контур) · 18 поз.',
      hint: 'Нажмите, чтобы открыть детальную схему машзала К-1200-6,8/50',
      box: { x: 1266, y: 24, w: 1176, h: 706 }
    },
    {
      id: 'cooling',
      badge: '3 · Градирня и 3-й контур · 11 поз.',
      hint: 'Нажмите, чтобы открыть схему градирни PAB и брызгального бассейна СБ',
      box: { x: 804, y: 774, w: 1638, h: 774 }
    }
  ];

  function buildOverviewConnectorSvg() {
    return `
      <svg id="ovConnectorSvg" class="svbu-ov-connectors" xmlns="${SVG_NS}" viewBox="0 0 ${OVERVIEW_W} ${OVERVIEW_H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <linearGradient id="ovBarHeat" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#0284C7"/><stop offset="60%" stop-color="#EA580C"/><stop offset="100%" stop-color="#DC2626"/>
          </linearGradient>
        </defs>

        <!-- 1. Магистраль свежего пара LBA: из ПГ-1 ГО (48, 281) по верхнему мосту в СРК Машзала (1284, 236) -->
        <path class="svbu-ov-halo" d="M48,281 L16,281 L16,12 L1238,12 L1238,236 L1284,236"/>
        <path class="svbu-ov-pipe is-steam" d="M48,281 L16,281 L16,12 L1238,12 L1238,236 L1284,236"/>
        <path class="svbu-ov-flow" data-ovflow="steam" d="M48,281 L16,281 L16,12 L1238,12 L1238,236 L1284,236"/>
        <polygon points="1276,236 1260,228 1260,244" fill="#DC2626"/>
        <rect x="640" y="2" width="420" height="22" rx="4" fill="#FFFFFF" stroke="#FECACA" stroke-width="1.2"/>
        <text id="ovBridgeSteam" x="850" y="17" text-anchor="middle" font-size="14" font-weight="700" fill="#991B1B">Свежий пар LBA · 7,00 МПа · 285,8 °C</text>

        <!-- 2. Магистраль питательной воды LAD: из ПВД Машзала (1284, 432) по среднему коридору в ПГ ГО (48, 320) -->
        <path class="svbu-ov-halo" d="M1284,432 L1238,432 L1238,744 L16,744 L16,320 L48,320"/>
        <path class="svbu-ov-pipe is-water" d="M1284,432 L1238,432 L1238,744 L16,744 L16,320 L48,320"/>
        <path class="svbu-ov-flow" data-ovflow="feed" d="M1284,432 L1238,432 L1238,744 L16,744 L16,320 L48,320"/>
        <polygon points="48,320 34,312 34,328" fill="#15803D"/>
        <rect x="330" y="732" width="380" height="22" rx="4" fill="#FFFFFF" stroke="#BBF7D0" stroke-width="1.2"/>
        <text id="ovBridgeFeed" x="520" y="747" text-anchor="middle" font-size="14" font-weight="700" fill="#166534">Питательная вода LAD · 225 °C · подача 100 %</text>

        <!-- 3. Водоводы PAB (3К): прямые вертикальные мосты между конденсаторами Машзала и градирней 3К -->
        <path class="svbu-ov-halo" d="M1785,790 L1785,716"/>
        <path class="svbu-ov-pipe is-water" d="M1785,790 L1785,716"/>
        <path class="svbu-ov-flow" data-ovflow="pab" d="M1785,790 L1785,716"/>
        <polygon points="1785,738 1777,752 1793,752" fill="#15803D"/>

        <path class="svbu-ov-halo" d="M1903,716 L1903,790"/>
        <path class="svbu-ov-pipe is-water" d="M1903,716 L1903,790"/>
        <path class="svbu-ov-flow" data-ovflow="pab" d="M1903,716 L1903,790"/>
        <polygon points="1903,768 1895,754 1911,754" fill="#15803D"/>
        <rect x="1710" y="741" width="268" height="22" rx="4" fill="#FFFFFF" stroke="#BBF7D0" stroke-width="1.2"/>
        <text x="1844" y="756" text-anchor="middle" font-size="13.5" font-weight="700" fill="#166534">PAB · 150 000 т/ч · 21,5 °C</text>

        <!-- 4. Промконтур СБ: от ТО САОЗ (поз. 10 ГО, x=740) вниз к промконтуру 3К (x=822, y=979 / 1024) -->
        <path class="svbu-ov-halo" d="M740,718 L740,979 L822,979"/>
        <path class="svbu-ov-pipe is-water" d="M740,718 L740,979 L822,979"/>
        <path class="svbu-ov-flow" data-ovflow="sb" d="M740,718 L740,979 L822,979"/>
        <path class="svbu-ov-halo" d="M822,1024 L768,1024 L768,718"/>
        <path class="svbu-ov-pipe is-water" d="M822,1024 L768,1024 L768,718"/>
        <path class="svbu-ov-flow" data-ovflow="sb" d="M822,1024 L768,1024 L768,718"/>
        <rect x="720" y="848" width="68" height="34" rx="4" fill="#FFFFFF" stroke="#BBF7D0" stroke-width="1.2"/>
        <text x="754" y="863" text-anchor="middle" font-size="11.5" font-weight="700" fill="#166534">Пром-</text>
        <text x="754" y="877" text-anchor="middle" font-size="11.5" font-weight="700" fill="#166534">контур</text>

        <!-- НИЖНИЙ ЛЕВЫЙ СЕКТОР A: Баланс цикла В-491 (1К → 2К → 3К) -->
        <g transform="translate(34, 774)">
          <rect x="0" y="0" width="676" height="366" rx="12" fill="#FFFFFF" stroke="#A9BDC9" stroke-width="2"/>
          <rect x="0" y="0" width="676" height="44" rx="12" fill="#E8EFF3"/>
          <rect x="0" y="32" width="676" height="12" fill="#E8EFF3"/>
          <line x1="0" y1="44" x2="676" y2="44" stroke="#C6D5DF" stroke-width="1.5"/>
          <text x="20" y="28" font-size="18" font-weight="800" fill="#16314A">ЭНЕРГЕТИЧЕСКИЙ БАЛАНС БЛОКА В-491 (1К → 2К → 3К)</text>

          <text x="22" y="84" font-size="16" font-weight="700" fill="#08131F">1-й контур · Тепловая мощность реактора (Nт)</text>
          <text id="ovBalNt" x="654" y="84" text-anchor="end" font-size="16" font-weight="800" fill="#16314A">3200 МВт (100,0 %)</text>
          <rect x="22" y="94" width="632" height="18" rx="6" fill="#E8EFF3" stroke="#CBD5E1" stroke-width="1"/>
          <rect id="ovBarNt" x="22" y="94" width="600" height="18" rx="6" fill="url(#ovBarHeat)"/>

          <text x="22" y="152" font-size="16" font-weight="700" fill="#08131F">2-й контур · Генератор ТЗВ-1200-2 → ОРУ (Nэ)</text>
          <text id="ovBalNe" x="654" y="152" text-anchor="end" font-size="16" font-weight="800" fill="#16314A">1200 МВт</text>
          <rect x="22" y="162" width="632" height="18" rx="6" fill="#E8EFF3" stroke="#CBD5E1" stroke-width="1"/>
          <rect id="ovBarNe" x="22" y="162" width="240" height="18" rx="6" fill="#2E4F6B"/>

          <text x="22" y="220" font-size="16" font-weight="700" fill="#08131F">3-й контур · Отвод тепла на градирню (Q₃к, ◇)</text>
          <text id="ovBalQ3k" x="654" y="220" text-anchor="end" font-size="16" font-weight="800" fill="#15803D">2000 МВт</text>
          <rect x="22" y="230" width="632" height="18" rx="6" fill="#E8EFF3" stroke="#CBD5E1" stroke-width="1"/>
          <rect id="ovBarQ3k" x="22" y="230" width="395" height="18" rx="6" fill="#0D9488"/>

          <line x1="20" y1="274" x2="656" y2="274" stroke="#E2E8F0" stroke-width="1.5"/>
          <text x="22" y="304" font-size="15.5" font-weight="700" fill="#2E4F6B">Состояние барьеров и СБ:</text>
          <text id="ovBalSafety" x="22" y="334" font-size="15.5" font-weight="700" fill="#166534">ГО герметична · САОЗ ВД/НД и ГЕ-1 в готовности · 16,2 МПа</text>
        </g>

        <!-- НИЖНИЙ ЛЕВЫЙ СЕКТОР B: Единая легенда ГОСТ 14202-69 и профиля ВВЭР -->
        <g transform="translate(34, 1164)">
          <rect x="0" y="0" width="676" height="384" rx="12" fill="#FFFFFF" stroke="#A9BDC9" stroke-width="2"/>
          <rect x="0" y="0" width="676" height="44" rx="12" fill="#E8EFF3"/>
          <rect x="0" y="32" width="676" height="12" fill="#E8EFF3"/>
          <line x1="0" y1="44" x2="676" y2="44" stroke="#C6D5DF" stroke-width="1.5"/>
          <text x="20" y="28" font-size="18" font-weight="800" fill="#16314A">УСЛОВНЫЕ ОБОЗНАЧЕНИЯ (ГОСТ 14202-69 · ВВЭР)</text>

          <line x1="24" y1="84" x2="84" y2="84" stroke="#15803D" stroke-width="5"/><text x="98" y="90" font-size="16" font-weight="600" fill="#08131F">Вода (1К, пит. вода, БОУ, PAB, СБ)</text>
          <line x1="24" y1="122" x2="84" y2="122" stroke="#DC2626" stroke-width="5"/><text x="98" y="128" font-size="16" font-weight="600" fill="#08131F">Пар (свежий, перегретый, отборы, сброс)</text>
          <line x1="24" y1="160" x2="84" y2="160" stroke="#2563EB" stroke-width="5"/><text x="98" y="166" font-size="16" font-weight="600" fill="#08131F">Воздух и паровоздушная смесь</text>
          <line x1="24" y1="198" x2="84" y2="198" stroke="#7C3AED" stroke-width="5"/><text x="98" y="204" font-size="16" font-weight="600" fill="#08131F">Растворы щёлочи и химреагентов</text>
          <line x1="24" y1="236" x2="84" y2="236" stroke="#15803D" stroke-width="5"/><line x1="24" y1="236" x2="84" y2="236" stroke="#EAB308" stroke-width="11" stroke-dasharray="5 12"/><text x="98" y="242" font-size="16" font-weight="600" fill="#08131F">Радиоактивная среда (жёлтые кольца)</text>
          <line x1="24" y1="274" x2="84" y2="274" stroke="#334155" stroke-width="4"/><text x="98" y="280" font-size="16" font-weight="600" fill="#08131F">Электрические связи (ТГ → ОРУ, САЭ)</text>

          <line x1="20" y1="302" x2="656" y2="302" stroke="#E2E8F0" stroke-width="1.5"/>
          <circle cx="38" cy="332" r="10" fill="#DC2626" stroke="#1E293B" stroke-width="2"/><text x="58" y="338" font-size="15.5" font-weight="700" fill="#08131F">Включено / открыто (ВВЭР)</text>
          <circle cx="338" cy="332" r="10" fill="#16A34A" stroke="#1E293B" stroke-width="2"/><text x="358" y="338" font-size="15.5" font-weight="700" fill="#08131F">Отключено / закрыто</text>
          <text x="24" y="366" font-size="14" font-weight="600" fill="#2E4F6B">Кликните по любому из 3 цехов справа — откроется его полная схема и реестр</text>
        </g>
      </svg>`;
  }

  function refreshOverviewConnectors(connectorSvg) {
    if (!connectorSvg) return;
    const s = S();
    const running = (typeof s.timeScale === 'number' ? s.timeScale : 1) !== 0;
    connectorSvg.classList.toggle('is-paused', !running);

    const ac = s.acPower !== false;
    const pwr = s.thermalPowerMW || 0;
    const elec = s.electricalPowerMW || 0;
    const q3k = Math.max(0, pwr - elec);
    const sbOn = Boolean(s.eccsPumpsRunning || s.sprinklerActive || s.primaryLeakActive);
    const show = s.showParticles !== false;

    const setOvFlow = (key, on) => {
      connectorSvg.querySelectorAll(`[data-ovflow="${key}"]`).forEach((p) => {
        p.classList.toggle('on', Boolean(on) && show);
      });
    };
    setOvFlow('steam', (s.turbineValvePct || 0) > 1 && pwr > 25);
    setOvFlow('feed', ac && (s.feedwaterFlowPct || 0) > 1);
    setOvFlow('pab', ac);
    setOvFlow('sb', sbOn);

    const setT = (id, text) => {
      const n = connectorSvg.querySelector('#' + id);
      if (n && n.textContent !== text) n.textContent = text;
    };
    const setW = (id, frac, maxW) => {
      const n = connectorSvg.querySelector('#' + id);
      if (n) n.setAttribute('width', (clamp(frac, 0, 1) * maxW).toFixed(1));
    };

    setT('ovBridgeSteam', `Свежий пар LBA · ${fx(s.steamHeaderPressMPa, 2)} МПа · ${fx(s.steamTempC, 1)} °C`);
    setT('ovBridgeFeed', `Питательная вода LAD · 225 °C · подача ${fx(s.feedwaterFlowPct, 0)} %`);
    setT('ovBalNt', `${int(pwr)} МВт (${fx(pwr / 3200 * 100, 1)} %)`);
    setT('ovBalNe', ac ? `${int(elec)} МВт` : '0 МВт (обесточивание)');
    setT('ovBalQ3k', ac ? `${int(q3k)} МВт` : 'Сброс в атмосферу / СПОТ');

    setW('ovBarNt', pwr / 3360, 632);
    setW('ovBarNe', ac ? elec / 3200 : 0, 632);
    setW('ovBarQ3k', ac ? q3k / 3200 : 0, 632);

    const safEl = connectorSvg.querySelector('#ovBalSafety');
    if (safEl) {
      const msg = s.primaryLeakActive
        ? `ТЕЧЬ 1К · САОЗ/СБ активны · ГО ${fx(s.containmentPressMPa, 3)} МПа`
        : s.az1Tripped
          ? `АЗ-1 сработала · остат. тепло ${int(s.decayHeatMW || pwr)} МВт`
          : `ГО герметична · САОЗ ВД/НД и ГЕ-1 в готовности · ${fx(s.primaryPressureMPa, 2)} МПа`;
      if (safEl.textContent !== msg) safEl.textContent = msg;
      safEl.setAttribute('fill', s.primaryLeakActive ? '#DC2626' : s.az1Tripped ? '#D97706' : '#166534');
    }
  }

  window.SvbuMimics = {
    OVERVIEW_W,
    OVERVIEW_H,
    OVERVIEW_ZONES,
    createTurbineZone,
    createCoolingZone,
    buildOverviewConnectorSvg,
    refreshOverviewConnectors
  };
})();
