// ============================================================================
// ReactorLab // Цифровой двойник ВВЭР-1200 (проект В-491, ЛАЭС-2)
// view_3d.js — Модуль 3D WebGL / Three.js PBR визуализации (threeCtrl)
// Модель реактора: GLB-ассет vver1200_rpv.glb (docs/blender/vver1200_reactor_v491.py, размеры по [ПР]: высота в сборе 19,41 м, корпус 11,185 м, фланец Ø4,585 м)
// Масштаб сцены: 1.0 единица Three.js = 1.0 метр
// ============================================================================

// ============================================================================
// БИБЛИОТЕЧНЫЙ FALLBACK: ВСТРОЕННЫЙ КОНТРОЛЛЕР ORBIT ДЛЯ ТРЕХМЕРНОЙ КАМЕРЫ
// ============================================================================
class VVEROrbitControls {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;
    this.target = new THREE.Vector3(0, 8.36, 0);
    this.enableDamping = true;
    this.dampingFactor = 0.06;
    this.maxDistance = 85.0;
    this.minDistance = 3.5;
    this.maxPolarAngle = Math.PI * 0.72;
    this.minPolarAngle = 0.04;
    this.autoRotate = true;
    this.autoRotateSpeed = 0.42;

    const offset = new THREE.Vector3().subVectors(this.camera.position, this.target);
    this.radius = offset.length() || 28.0;
    this.theta = Math.atan2(offset.x, offset.z);
    this.phi = Math.acos(Math.max(-1, Math.min(1, offset.y / (this.radius || 1))));

    this.targetRadius = this.radius;
    this.targetTheta = this.theta;
    this.targetPhi = this.phi;

    this.isDragging = false;
    this.isPanning = false;
    this.wasMultiTouch = false;
    this.prevMouse = { x: 0, y: 0 };
    this._touch = {
      mode: null,
      prevX: 0,
      prevY: 0,
      prevDist: 0,
      prevMidX: 0,
      prevMidY: 0
    };

    domElement.style.touchAction = 'none';

    this._onMouseDown = (e) => {
      if (e.button === 0 && !e.shiftKey) {
        this.isDragging = true;
        this.autoRotate = false;
        const arBtn = document.getElementById('btnThreeAutoRotate');
        if (arBtn) arBtn.classList.remove('active');
      } else if (e.button === 2 || (e.button === 0 && e.shiftKey)) {
        this.isPanning = true;
      }
      this.prevMouse.x = e.clientX;
      this.prevMouse.y = e.clientY;
    };

    this._onMouseMove = (e) => {
      const dx = e.clientX - this.prevMouse.x;
      const dy = e.clientY - this.prevMouse.y;
      this.prevMouse.x = e.clientX;
      this.prevMouse.y = e.clientY;

      if (this.isDragging) {
        this.targetTheta -= dx * 0.0072;
        this.targetPhi = Math.max(this.minPolarAngle, Math.min(this.maxPolarAngle, this.targetPhi - dy * 0.0072));
      } else if (this.isPanning) {
        const factor = this.radius * 0.0015;
        const forward = new THREE.Vector3().subVectors(this.target, this.camera.position).normalize();
        const right = new THREE.Vector3().crossVectors(forward, this.camera.up).normalize();
        const up = new THREE.Vector3().crossVectors(right, forward).normalize();
        this.target.addScaledVector(right, -dx * factor);
        this.target.addScaledVector(up, dy * factor);
      }
    };

    this._onMouseUp = () => {
      this.isDragging = false;
      this.isPanning = false;
    };

    this._onTouchStart = (e) => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        this.wasMultiTouch = false;
        this.isDragging = true;
        this.isPanning = false;
        this.autoRotate = false;
        const arBtn = document.getElementById('btnThreeAutoRotate');
        if (arBtn) arBtn.classList.remove('active');
        this._touch.mode = 'rotate';
        this._touch.prevX = t.clientX;
        this._touch.prevY = t.clientY;
      } else if (e.touches.length >= 2) {
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        this.wasMultiTouch = true;
        this.isDragging = false;
        this.isPanning = true;
        this.autoRotate = false;
        const arBtn = document.getElementById('btnThreeAutoRotate');
        if (arBtn) arBtn.classList.remove('active');
        this._touch.mode = 'pinch';
        this._touch.prevDist = Math.max(12, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
        this._touch.prevMidX = (t1.clientX + t2.clientX) / 2;
        this._touch.prevMidY = (t1.clientY + t2.clientY) / 2;
      }
    };

    this._onTouchMove = (e) => {
      if (e.touches.length === 1 && this._touch.mode === 'rotate') {
        e.preventDefault();
        const t = e.touches[0];
        const dx = t.clientX - this._touch.prevX;
        const dy = t.clientY - this._touch.prevY;
        this._touch.prevX = t.clientX;
        this._touch.prevY = t.clientY;
        this.targetTheta -= dx * 0.0082;
        this.targetPhi = Math.max(this.minPolarAngle, Math.min(this.maxPolarAngle, this.targetPhi - dy * 0.0082));
      } else if (e.touches.length >= 2) {
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.max(12, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;

        if (this._touch.mode !== 'pinch') {
          this._touch.mode = 'pinch';
          this._touch.prevDist = dist;
          this._touch.prevMidX = midX;
          this._touch.prevMidY = midY;
          return;
        }

        const factor = this._touch.prevDist / dist;
        this.targetRadius = Math.max(this.minDistance, Math.min(this.maxDistance, this.targetRadius * factor));
        if (window.threeCtrl) window.threeCtrl.updateHudZoom();

        const panDx = midX - this._touch.prevMidX;
        const panDy = midY - this._touch.prevMidY;
        const panFactor = this.radius * 0.0018;
        const forward = new THREE.Vector3().subVectors(this.target, this.camera.position).normalize();
        const right = new THREE.Vector3().crossVectors(forward, this.camera.up).normalize();
        const up = new THREE.Vector3().crossVectors(right, forward).normalize();
        this.target.addScaledVector(right, -panDx * panFactor);
        this.target.addScaledVector(up, panDy * panFactor);

        this._touch.prevDist = dist;
        this._touch.prevMidX = midX;
        this._touch.prevMidY = midY;
      }
    };

    this._onTouchEnd = (e) => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        this._touch.mode = 'rotate';
        this._touch.prevX = t.clientX;
        this._touch.prevY = t.clientY;
        this.isDragging = true;
        this.isPanning = false;
      } else if (e.touches.length === 0) {
        this._touch.mode = null;
        this.isDragging = false;
        this.isPanning = false;
        setTimeout(() => { this.wasMultiTouch = false; }, 120);
      }
    };

    this._onWheel = (e) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.09 : 0.91;
      this.targetRadius = Math.max(this.minDistance, Math.min(this.maxDistance, this.targetRadius * factor));
      if (window.threeCtrl) window.threeCtrl.updateHudZoom();
    };

    this._onContextMenu = (e) => e.preventDefault();

    domElement.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mouseup', this._onMouseUp);
    domElement.addEventListener('touchstart', this._onTouchStart, { passive: false });
    domElement.addEventListener('touchmove', this._onTouchMove, { passive: false });
    domElement.addEventListener('touchend', this._onTouchEnd, { passive: false });
    domElement.addEventListener('touchcancel', this._onTouchEnd, { passive: false });
    domElement.addEventListener('wheel', this._onWheel, { passive: false });
    domElement.addEventListener('contextmenu', this._onContextMenu);
  }

  update(dt = 0.016) {
    if (this.autoRotate && !this.isDragging && !this.isPanning) {
      this.targetTheta += this.autoRotateSpeed * dt * 0.5;
    }
    const damp = this.enableDamping ? Math.min(1, dt * 14) : 1;
    this.theta += (this.targetTheta - this.theta) * damp;
    this.phi += (this.targetPhi - this.phi) * damp;
    this.radius += (this.targetRadius - this.radius) * damp;

    const sinPhiRadius = Math.sin(this.phi) * this.radius;
    this.camera.position.x = this.target.x + sinPhiRadius * Math.sin(this.theta);
    this.camera.position.y = this.target.y + Math.cos(this.phi) * this.radius;
    this.camera.position.z = this.target.z + sinPhiRadius * Math.cos(this.theta);
    this.camera.lookAt(this.target);
  }

  syncFromCamera() {
    const offset = new THREE.Vector3().subVectors(this.camera.position, this.target);
    this.radius = offset.length() || 28.0;
    this.targetRadius = this.radius;
    this.theta = Math.atan2(offset.x, offset.z);
    this.targetTheta = this.theta;
    this.phi = Math.acos(Math.max(-1, Math.min(1, offset.y / (this.radius || 1))));
    this.targetPhi = this.phi;
  }

  dispose() {
    if (!this.domElement) return;
    this.domElement.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mouseup', this._onMouseUp);
    this.domElement.removeEventListener('touchstart', this._onTouchStart);
    this.domElement.removeEventListener('touchmove', this._onTouchMove);
    this.domElement.removeEventListener('touchend', this._onTouchEnd);
    this.domElement.removeEventListener('touchcancel', this._onTouchEnd);
    this.domElement.removeEventListener('wheel', this._onWheel);
    this.domElement.removeEventListener('contextmenu', this._onContextMenu);
  }
}

// ============================================================================
// БАЗА ДАННЫХ ИНЖЕНЕРНЫХ УЗЛОВ ВВЭР-1200 (ПРОЕКТ В-491, МАСШТАБ 1 ЕД = 1 М)
// Геометрия модели: высота в сборе 19,41 м (корпус 11,185 + верхний блок 8,225), начало координат — низ днища
// ============================================================================
const VVER_SPECS = {
  rpv: {
    tag: 'БАРЬЕР БЕЗОПАСНОСТИ · 1-Й КОНТУР',
    title: 'Корпус реактора ВВЭР-1200',
    desc: 'Толстостенный сосуд давления из стали 15Х2НМФА с внутренней антикоррозионной наплавкой 9 мм: удерживает теплоноситель при 16,2 МПа и направляет поток от холодных патрубков вниз по кольцевому зазору к днищу и далее вверх через активную зону.',
    specs: [
      ['Высота / в сборе', '11,185 / 19,41 м'],
      ['Ø внутр. / наруж. (АЗ)', '4,250 / 4,645 м'],
      ['Стенка + наплавка', '197,5 + 9 мм'],
      ['Рабочее / расч. P₁', '16,2 / 17,64 МПа']
    ],
    camOffset: [15.5, 10.0, 22.0],
    labelPos: [0.0, 1.15, 2.25],
    hot: false
  },
  upper_block: {
    tag: 'СИСТЕМА УПРАВЛЕНИЯ И ЗАЩИТЫ',
    title: 'Верхний блок и 121 привод ШЭМ-3',
    desc: 'Эллиптическая крышка 320 мм герметизирует реактор сверху и несёт 121 патрубок СУЗ с шаговыми приводами ШЭМ-3, 18 патрубков ВРК, воздушный коллектор охлаждения и траверсу с серьгой под полярный кран для подъёма при ППР.',
    specs: [
      ['Приводы СУЗ', '121 ШЭМ-3'],
      ['Патрубки ВРК', '18 шт.'],
      ['Падение ОР СУЗ (АЗ)', '1,2–4,0 с'],
      ['Высота / масса', '8,22 м / 137 т']
    ],
    camOffset: [11.5, 19.2, 15.0],
    labelPos: [1.55, 17.4, 1.55],
    hot: true
  },
  flange: {
    tag: 'ГЕРМЕТИЧНЫЙ ФЛАНЕЦ КОРПУСА',
    title: 'Главный разъём и 54 шпильки М170',
    desc: 'Разъёмное соединение корпуса и крышки для перегрузки топлива. Две прутковые прокладки в кольцевых канавках фланца удерживают 16,2 МПа; плотность контролируется по давлению в полости между ними.',
    specs: [
      ['Шпильки разъёма', '54 × М170×6'],
      ['Ø фланца корп. / крышки', '4,585 / 4,580 м'],
      ['Уплотнение', '2 прутковые прокладки'],
      ['Контроль', 'протечки между прокл.']
    ],
    camOffset: [9.0, 13.0, 11.0],
    labelPos: [-2.25, 11.75, 0.95],
    hot: false
  },
  nozzles: {
    tag: 'ПЕРВЫЙ КОНТУР ТЕПЛОНОСИТЕЛЯ',
    title: 'Патрубки Ду-850 ГЦТ',
    desc: 'Двухъярусная зона 4 петель ГЦТ: холодная вода 298,6 °C входит в нижний ярус Ду-850 и уходит в опускной зазор за шахтой; нагретая до 329,7 °C выходит из верхнего яруса через окна в шахте и БЗТ.',
    specs: [
      ['Количество патрубков', '8 шт. (4 гор. + 4 хол.)'],
      ['Т вх. / Т вых.', '298,6 / 329,7 °C'],
      ['Расход через реактор', '88 000 м³/ч'],
      ['Габарит по патрубкам', '5,260 м']
    ],
    camOffset: [10.0, 10.5, 10.5],
    labelPos: [2.75, 7.535, 0.95],
    hot: true
  },
  barrel: {
    tag: 'ВНУТРИКОРПУСНЫЕ УСТРОЙСТВА',
    title: 'Шахта реактора (ВКУ)',
    desc: 'Подвешена на бурте фланца корпуса и разделяет опускной (холодный) и подъёмный (горячий) потоки. Перфорированное днище выравнивает поток на входе в зону; опорная плита несёт вес 163 ТВС, выгородки и БЗТ.',
    specs: [
      ['Материал', '08Х18Н10Т'],
      ['Высота / масса', '10,87 м / 76 т'],
      ['Опоры ТВС', '163, шаг 236 мм'],
      ['Выход потока', '4 окна напротив Ду-850']
    ],
    camOffset: [9.5, 7.8, 12.5],
    labelPos: [-2.15, 2.85, 1.05],
    hot: false,
    internal: true
  },
  shroud: {
    tag: 'ВЫГОРОДКА И АКТИВНАЯ ЗОНА',
    title: 'Выгородка (4 кольца 08Х18Н10Т)',
    desc: 'Повторяет контур 163 шестигранных ТВС (зазор 4 мм), исключает протечки теплоносителя мимо топлива и вместе с водой в зазоре снижает флюенс быстрых нейтронов на стенку корпуса.',
    specs: [
      ['Высота / масса', '4,45 м / 38 т'],
      ['Материал', '08Х18Н10Т, 4 кольца'],
      ['Охват', 'вся высота активной зоны'],
      ['Назначение', 'защита корпуса от нейтр.']
    ],
    camOffset: [9.0, 7.2, 11.0],
    labelPos: [-2.05, 5.85, 1.15],
    hot: false,
    internal: true
  },
  core: {
    tag: 'АКТИВНАЯ ЗОНА ВВЭР-1200',
    title: 'Активная зона: 163 ТВС-2М',
    desc: 'Место выделения 3200 МВт тепла: 163 бесчехловые ТВС-2М (по 312 твэлов Э-110 с таблетками UO₂). Вода поднимается снизу вверх между твэлами, замедляет нейтроны и нагревается на ΔT = 31,1 °C.',
    specs: [
      ['ТВС-2М / твэлов', '163 × 312 шт.'],
      ['Высота ТВС / топлива', '4,570 / 3,730 м'],
      ['Оболочка / топливо', 'Э-110 / UO₂ (≤4,95 %)'],
      ['ΔT / запас до кипения', '31,1 / ≈18,7 °C']
    ],
    actionLabel: 'Открыть 3D Активной зоны (163 ТВС) →',
    actionMode: 'core',
    camOffset: [8.2, 6.2, 10.6],
    labelPos: [2.05, 4.35, 1.15],
    hot: true,
    internal: true
  },
  bzt: {
    tag: 'ВЕРХНИЕ ВКУ И СУЗ',
    title: 'Блок защитных труб (БЗТ)',
    desc: 'Прижимает головки 163 ТВС от всплытия в потоке воды и защищает 121 кластер ПС СУЗ и штанги приводов от поперечной вибрации струй на выходе к горячим патрубкам Ду-850.',
    specs: [
      ['Высота / масса', '7,46 м / 70 т'],
      ['Каркасы ПС СУЗ', '121 шт.'],
      ['Каналы СВРД', '54 шт.'],
      ['Функция', 'прижим ТВС и защита СУЗ']
    ],
    camOffset: [9.5, 11.2, 11.8],
    labelPos: [-2.05, 9.65, 1.15],
    hot: false,
    internal: true
  },

  // Режим «Оборудование РУ» (модель vver1200_primary_circuit.glb)
  eq_overview: {
    tag: 'ОБОРУДОВАНИЕ РУ',
    title: 'Реакторная установка: 4 петли',
    desc: 'Компоновка оборудования первого контура и систем безопасности. Нажмите на узел на схеме или в списке, чтобы открыть его отдельно.',
    specs: [
      ['Петли ГЦК', '4'],
      ['Источник 3D-модели', 'АЭМ-технологии, aemtech.ru']
    ],
    nodes: ['eq_reactor', 'eq_sg', 'eq_rcp', 'eq_pressurizer', 'eq_bubbler', 'eq_saoz', 'eq_catcher', 'eq_loop', 'eq_pipes'],
    showPin: false
  },
  eq_reactor: {
    tag: 'ОБОРУДОВАНИЕ РУ',
    title: 'Реактор В-491',
    desc: 'Центральный элемент установки. Подробная модель корпуса и внутрикорпусных устройств доступна в основном режиме 3D-сцены.',
    specs: [
      ['Высота с верхним блоком', '19,41 м'],
      ['Давление', '16,2 МПа']
    ],
    showPin: false
  },
  eq_sg: {
    tag: 'ОБОРУДОВАНИЕ РУ',
    title: 'Парогенератор ПГВ-1000МКП',
    desc: 'Горизонтальный теплообменник. Теплоноситель первого контура нагревает и испаряет воду второго контура, не смешиваясь с ней.',
    specs: [
      ['Количество', '4 шт.'],
      ['Контур', 'Первый / второй']
    ],
    showPin: false
  },
  eq_rcp: {
    tag: 'ОБОРУДОВАНИЕ РУ',
    title: 'Главный циркуляционный насос ГЦНА-1391',
    desc: 'Вертикальный насос, прокачивающий теплоноситель через реактор и парогенератор своей петли.',
    specs: [
      ['Количество', '4 шт.'],
      ['Контур', 'Первый']
    ],
    showPin: false
  },
  eq_pressurizer: {
    tag: 'ОБОРУДОВАНИЕ РУ',
    title: 'Компенсатор давления',
    desc: 'Вертикальный сосуд с паровой подушкой, поддерживающий давление первого контура и сглаживающий его колебания.',
    specs: [
      ['Объём', '79 м³'],
      ['Количество', '1 шт.']
    ],
    showPin: false
  },
  eq_bubbler: {
    tag: 'ОБОРУДОВАНИЕ РУ',
    title: 'Барботер',
    desc: 'Горизонтальная ёмкость, принимающая и конденсирующая пар при срабатывании импульсных предохранительных устройств компенсатора давления.',
    specs: [
      ['Количество', '1 шт.'],
      ['Связан с', 'Компенсатором давления']
    ],
    showPin: false
  },
  eq_saoz: {
    tag: 'ОБОРУДОВАНИЕ РУ',
    title: 'Гидроёмкости САОЗ',
    desc: 'Ёмкости системы аварийного охлаждения зоны с раствором бора. При падении давления в первом контуре раствор поступает в реактор.',
    specs: [
      ['Количество', '4 шт.'],
      ['Тип системы', 'Безопасность']
    ],
    showPin: false
  },
  eq_catcher: {
    tag: 'ОБОРУДОВАНИЕ РУ',
    title: 'Устройство локализации расплава',
    desc: 'Конструкция под днищем реактора, рассчитанная на удержание и охлаждение расплава активной зоны при тяжёлой аварии.',
    specs: [
      ['Расположение', 'Под корпусом реактора'],
      ['Тип системы', 'Безопасность']
    ],
    showPin: false
  },
  eq_loop: {
    tag: 'ОБОРУДОВАНИЕ РУ',
    title: 'Главный циркуляционный трубопровод',
    desc: 'Трубопроводы Ду-850, соединяющие реактор, парогенератор и ГЦНА в одну из четырёх петель первого контура.',
    specs: [
      ['Условный проход', 'Ду-850'],
      ['Количество петель', '4']
    ],
    showPin: false
  },
  eq_pipes: {
    tag: 'ОБОРУДОВАНИЕ РУ',
    title: 'Трубопроводы систем безопасности',
    desc: 'Соединительные линии между гидроёмкостями и реактором.',
    specs: [
      ['Назначение', 'Подача раствора бора'],
      ['Тип системы', 'Безопасность']
    ],
    showPin: false
  },

  // Режим «Активная зона» (vver1200_core_unit.glb: 163 ТВС-2М + 121 ПС СУЗ)
  core_overview: {
    mode: 'core',
    tag: 'АКТИВНАЯ ЗОНА В-491',
    title: 'Активная зона: 163 ТВС-2М',
    desc: 'Гексагональная решётка 163 бесчехловых ТВС-2М (шаг 236 мм) и 121 кластер ПС СУЗ: группы АЗ №1–11 (на верхнем концевике при работе) и рабочая группа №12.',
    specs: [
      ['ТВС-2М / ПС СУЗ', '163 / 121 шт.'],
      ['Шаг решётки', '236 мм'],
      ['Топливный столб', '3,730 м (хол.)'],
      ['Тепловая мощность', '3200 МВт']
    ],
    showPin: false
  },

  // Режим «ТВС-2М» (vver1200_tvs2m.glb)
  tvs_overview: {
    mode: 'tvs',
    tag: 'ТОПЛИВНАЯ СБОРКА ТВС-2М',
    title: 'ТВС-2М (бесчехловая)',
    desc: 'Шестигранная бесчехловая кассета с каркасом из 18 направляющих каналов (Э-635), 1 центрального канала и 13 сотовых дистанционирующих решёток (Э-110), несущих 312 твэлов и твэгов.',
    specs: [
      ['Высота / «под ключ»', '4,570 м / 235,1 мм'],
      ['Твэлы / КН / ЦТ', '312 / 18 / 1'],
      ['Дистанц. решётки', '13 шт. (Э-110)'],
      ['Масса ТВС / UO₂', '742 кг / 534 кг']
    ],
    actionLabel: 'Осмотреть твэл и таблетку UO₂ →',
    actionMode: 'fuelrod',
    showPin: false
  },
  tvs_head: {
    mode: 'tvs',
    tag: 'ВЕРХНИЙ УЗЕЛ ТВС-2М',
    title: 'Головка ТВС и блок пружин',
    desc: 'Сопрягается с нижней плитой БЗТ, защищает верхние торцы твэлов и удерживает сборку от всплытия. 18 пружин ХН77ТЮР обеспечивают номинальный ход поджатия 22 мм; внутри — труба СВРД.',
    specs: [
      ['Высота / Ø обечайки', '347 мм / 170 мм'],
      ['Пружины поджатия', '18 шт. (ХН77ТЮР)'],
      ['Материал головки', 'Сталь 12Х18Н10Т'],
      ['Ход пружин (сборка)', '22,0 мм']
    ],
    camOffset: [1.55, 4.75, 1.85],
    labelPos: [0, 4.42, 0.08],
    hot: false
  },
  tvs_rcca: {
    mode: 'tvs',
    tag: 'ОРГАН РЕГУЛИРОВАНИЯ СУЗ',
    title: 'Кластер ПС СУЗ (18 ПЭЛ)',
    desc: 'Пучок 18 поглощающих элементов в оболочке 42ХНМ, подвешенных на 6-лучевой траверсе. Нижние 0,30 м заполнены титанатом диспрозия Dy₂O₃·TiO₂, верхние 3,48 м — карбидом бора B₄C.',
    specs: [
      ['Высота / масса', '4,367 м / 20,1 кг'],
      ['ПЭЛ Ø / стенка', '8,2 / 0,55 мм'],
      ['Поглотитель', 'B₄C (3,48 м) + Dy₂O₃·TiO₂ (0,30 м)'],
      ['Время падения АЗ', '1,2–4,0 с']
    ],
    camOffset: [1.65, 5.25, 1.95],
    labelPos: [0, 4.72, 0.09],
    hot: true
  },
  tvs_fuel_rods: {
    mode: 'tvs',
    tag: 'ПУЧОК ТВЭЛОВ И ТВЭГОВ',
    title: '312 твэлов Э-110 (шаг 12,75 мм)',
    desc: 'Гладкостержневые цилиндрические твэлы по треугольной сетке; в части ТВС 6, 9 или 12 периферийных позиций занимают твэги (UO₂ + 5–8 % Gd₂O₃) для профилирования поля энерговыделения.',
    specs: [
      ['Сетка / шаг', 'Треугольная / 12,75 мм'],
      ['Оболочка Ø нар./вн.', '9,1 / 7,73 мм (Э-110)'],
      ['Длина твэла / столба', '4,031 / 3,730 м'],
      ['T оболочки (НЭ)', '≤ 355 °C']
    ],
    camOffset: [1.75, 2.55, 2.05],
    labelPos: [0.11, 2.50, 0.06],
    hot: true
  },
  tvs_grids: {
    mode: 'tvs',
    tag: 'КАРКАС И ДИСТАНЦИОНИРОВАНИЕ',
    title: '13 сотовых решёток (ДР)',
    desc: 'Сотовые дистанционирующие решётки из сплава Э-110 приварены к 18 направляющим каналам. Наружный обод имеет скосы, исключающие зацепление соседних ТВС при перегрузке.',
    specs: [
      ['Количество ДР', '13 шт.'],
      ['Материал', 'Сплав Э-110'],
      ['Размер «под ключ»', '235,1 мм'],
      ['Тип ячеек', 'Сотовый (треуг. шаг)']
    ],
    camOffset: [1.45, 3.10, 1.70],
    labelPos: [-0.11, 2.88, 0.06],
    hot: false
  },
  tvs_guide_tubes: {
    mode: 'tvs',
    tag: 'НЕСУЩИЙ КАРКАС ТВС-2М',
    title: '18 КН и центральный канал (Э-635)',
    desc: 'Трубы из циркониевого сплава Э-635 воспринимают осевые усилия через цанговое крепление к головке и нижней решётке. В нижней части КН — 4 отверстия Ø2 мм для демпфирования и протока.',
    specs: [
      ['Каналы (КН + ЦТ)', '18 + 1 шт.'],
      ['Материал / длина КН', 'Э-635 / 4,241 м'],
      ['Ø наруж. / внутр.', '12,9 / 10,9 мм'],
      ['Отверстия снизу КН', '4 × Ø2 мм']
    ],
    camOffset: [1.50, 1.85, 1.80],
    labelPos: [0.16, 1.15, 0.10],
    hot: false
  },
  tvs_tail: {
    mode: 'tvs',
    tag: 'НИЖНИЙ ОПОРНЫЙ УЗЕЛ',
    title: 'Хвостовик и нижняя решётка',
    desc: 'Устанавливается сферической поверхностью в конусное гнездо днища шахты ВКУ; фиксирующий палец задаёт однозначную ориентацию ТВС. Нижняя решётка цангой удерживает 312 твэлов.',
    specs: [
      ['Ø хвостовика', '195 мм'],
      ['Материал', 'Сталь 12Х18Н10Т'],
      ['Крепление твэлов', 'Цанговое к нижней реш.'],
      ['Опора в шахте', 'Сфера / паз ориентации']
    ],
    camOffset: [1.45, 0.45, 1.65],
    labelPos: [0, 0.14, 0.10],
    hot: false
  },
  tvs_scale_ref: {
    mode: 'tvs',
    tag: 'РЕАЛЬНЫЙ МАСШТАБ 1:1',
    title: 'Мерная рейка (рост 1,75 м)',
    desc: 'Инженерная мерная рейка 0–4,57 м с отметкой среднего роста человека (1,75 м). Одна ТВС-2М в 2,6 раза выше человека при ширине «под ключ» всего 23,5 см.',
    specs: [
      ['Рост эталона', '1,75 м'],
      ['Высота ТВС-2М', '4,570 м (×2,6)'],
      ['Ширина «под ключ»', '235,1 мм'],
      ['Масса ТВС в сборе', '742 кг']
    ],
    camOffset: [1.2, 2.0, 3.8],
    labelPos: [-0.92, 1.88, 0.05],
    hot: false
  },

  // Режим «Твэл и UO₂» (vver1200_fuel_rod.glb, масштаб 100×: 1 ед. = 10 мм)
  rod_overview: {
    mode: 'fuelrod',
    tag: '1-Й И 2-Й БАРЬЕРЫ БЕЗОПАСНОСТИ',
    title: 'Твэл Э-110 и таблетка UO₂',
    desc: 'Разрез твэла ВВЭР-1200 (условный разрыв ~3,88 м; полная длина 4031 мм) рядом с эталонами 1:1: батарейкой AA (Ø14,5 × 50,5 мм), таблеткой UO₂ (Ø7,6 × 11 мм) и линейкой 0–150 мм. Справа — таблетка в разрезе ×3.',
    specs: [
      ['Длина / столб UO₂', '4,031 м / 3,730 м'],
      ['Оболочка (Э-110)', 'Ø9,1 / 7,73 мм (0,685 мм)'],
      ['Таблетка UO₂', 'Ø7,6 × ≈11 мм ◇'],
      ['Эталон AA', 'Ø14,5 × 50,5 мм (толще!)']
    ],
    showPin: false
  },
  rod_cladding: {
    mode: 'fuelrod',
    tag: '2-Й ФИЗИЧЕСКИЙ БАРЬЕР',
    title: 'Оболочка Э-110 (Ø9,1 мм)',
    desc: 'Циркониевая трубка (Zr + 1% Nb) со сверхнизким сечением захвата тепловых нейтронов и коррозионной стойкостью в воде 1К. Внутри — гелий и аргон.',
    specs: [
      ['Ø наруж. / внутр.', '9,1 / 7,73 мм'],
      ['Толщина стенки', '0,685 мм'],
      ['Предел при ПА', '≤ 1200 °C'],
      ['Предел НЭ (обол.)', '≤ 355 °C']
    ],
    camOffset: [-3.2, 7.2, 7.2],
    labelPos: [-3.5, 6.26, 0.10],
    hot: false
  },
  rod_pellets: {
    mode: 'fuelrod',
    tag: 'ТОПЛИВНЫЙ СТОЛБ',
    title: 'Таблетки UO₂',
    desc: 'Столб спечённых таблеток двуокиси урана высотой 3730 мм (в холодном состоянии). Радиальный зазор (0,065 мм на радиус) компенсирует тепловое расширение и распухание.',
    specs: [
      ['Наружный Ø / зазор', '7,6 мм / 0,065 мм'],
      ['Плотность UO₂', '10,4–10,7 г/см³'],
      ['T плавления UO₂', '≈ 2800 °C'],
      ['Обогащение (стац.)', 'до 4,95 % U-235']
    ],
    camOffset: [0.6, 7.1, 6.8],
    labelPos: [0.45, 6.26, 0.25],
    hot: true
  },
  rod_pellet_hero: {
    mode: 'fuelrod',
    tag: '1-Й БАРЬЕР — ТОПЛИВНАЯ МАТРИЦА',
    title: 'Таблетка UO₂ (разрез ×3)',
    desc: 'Осевое отверстие Ø1,2 мм снижает максимальную температуру в центре таблетки и служит коллектором для газообразных продуктов деления; фаски и лунки компенсируют распухание.',
    specs: [
      ['Ø таблетки / отв.', '7,6 мм / 1,2 мм'],
      ['Масштаб модели', '×3 к твэлу'],
      ['Массовая доля U', '≥ 87,9 %'],
      ['В твэгах (Gd₂O₃)', '5,0 или 8,0 %']
    ],
    camOffset: [5.4, 4.4, 8.8],
    labelPos: [4.40, 4.35, 0.35],
    hot: true
  },
  rod_spring: {
    mode: 'fuelrod',
    tag: 'КОМПЕНСАЦИОННЫЙ ОБЪЁМ',
    title: 'Пружина 12Х18Н10Т',
    desc: 'Размещена в верхней газосборной полости между разрезной втулкой Э-110 и верхней заглушкой: удерживает столб таблеток при транспортировке и оставляет свободный объём для ГПД.',
    specs: [
      ['Материал пружины', 'Сталь 12Х18Н10Т'],
      ['Опорная втулка', 'Разрезная (Э-110)'],
      ['Газовая среда', 'Гелий + аргон'],
      ['Макс. линейная q', '420 Вт/см (твэл)']
    ],
    camOffset: [4.2, 7.1, 7.2],
    labelPos: [4.0, 6.26, 0.10],
    hot: false
  },
  rod_plugs: {
    mode: 'fuelrod',
    tag: 'ГЕРМЕТИЗАЦИЯ ТВЭЛА',
    title: 'Заглушки Э-110',
    desc: 'Герметизируются электронно-лучевой сваркой с последующим отжигом швов. Нижняя заглушка профилирована под цанговое крепление в нижней несущей решётке ТВС.',
    specs: [
      ['Материал', 'Сплав Э-110'],
      ['Сварка', 'Электронно-лучевая'],
      ['Длина твэла общая', '4031 мм'],
      ['Контроль плотности', 'Экспл. предел 0,2 %']
    ],
    camOffset: [-6.8, 7.1, 6.8],
    labelPos: [-7.0, 6.22, 0.0],
    hot: false
  },
  rod_scale_aa: {
    mode: 'fuelrod',
    tag: 'ЭТАЛОН МАСШТАБА 1:1',
    title: 'Батарейка AA (Ø14,5 × 50,5 мм)',
    desc: 'Стандартный элемент IEC R6 в том же масштабе 100×, что и твэл сверху: твэл ВВЭР-1200 (Ø9,1 мм) заметно тоньше пальчиковой батарейки, а одна таблетка UO₂ (≈11 мм) в 4,6 раза короче её.',
    specs: [
      ['Диаметр AA / твэла', '14,5 / 9,1 мм'],
      ['Длина AA / таблетки', '50,5 / ≈11 мм ◇'],
      ['Линейка снизу', '0–150 мм (шаг 5/10 мм)'],
      ['Назначение', 'Визуальный масштаб 1:1']
    ],
    camOffset: [-2.8, 3.0, 7.6],
    labelPos: [-2.95, 3.05, 0.15],
    hot: false
  },
  rod_pellet_1to1: {
    mode: 'fuelrod',
    tag: 'ЭТАЛОН МАСШТАБА 1:1',
    title: 'Таблетка UO₂ (1:1)',
    desc: 'Топливная таблетка в одном масштабе с батарейкой AA и твэлом: диаметр 7,6 мм, высота ≈11 мм (◇), центральное отверстие 1,2 мм.',
    specs: [
      ['Ø / высота', '7,6 мм / ≈11 мм ◇'],
      ['Осевое отверстие', 'Ø1,2 мм'],
      ['Масштаб', '1:1 с батарейкой AA'],
      ['Топливо', 'UO₂ (10,4–10,7 г/см³)']
    ],
    camOffset: [0.85, 2.8, 6.4],
    labelPos: [0.85, 2.85, 0.15],
    hot: true
  }
};

// Сопоставление узлов GLB (имена после санитизации GLTFLoader) с карточками VVER_SPECS.
// PBR-материалы задаются в самом GLB (исходник docs/blender/VVER1200_primary_circuit.blend).
const EQUIPMENT_PARTS = [
  { match: /^reactor/, id: 'eq_reactor' },
  { match: /^D_02/, id: 'eq_sg' },
  { match: /^D_03/, id: 'eq_rcp' },
  { match: /^D_04/, id: 'eq_pressurizer' },
  { match: /^D_05/, id: 'eq_bubbler' },
  { match: /^D_08/, id: 'eq_catcher' },
  { match: /^Hydraulic_capacity_SAOZ/, id: 'eq_saoz' },
  { match: /^Pipeline_(Hot|Cold)/, id: 'eq_loop' },
  { match: /^Pipeline/, id: 'eq_pipes' }
];

const EQUIPMENT_NODE_LABELS = {
  eq_reactor: 'Реактор',
  eq_sg: 'Парогенератор',
  eq_rcp: 'ГЦНА',
  eq_pressurizer: 'Компенсатор давления',
  eq_bubbler: 'Барботер',
  eq_saoz: 'Гидроёмкости САОЗ',
  eq_catcher: 'УЛР',
  eq_loop: 'ГЦТ',
  eq_pipes: 'Трубопроводы безопасности'
};

const EQUIPMENT_SCALE = 4.19; // модель «Вся установка» (aemtech): реактор 3.99 ед. → ≈16,7 м в сцене; масштаб условный, точная модель реактора — vver1200_rpv.glb (19,41 м)
const EQUIPMENT_VIEWS = {
  iso: { pos: [44, 34, 53], look: [0, 15, 0] },
  vessel: { pos: [18, 15, 20], look: [0, 8.36, 0] },
  top: { pos: [0.01, 110, 0.01], look: [0, 15, 0] },
  ulr: { pos: [18, -2, 20], look: [0, -2, 0] }
};

// ============================================================================
// ОБЪЕКТ УПРАВЛЕНИЯ 3D-СЦЕНОЙ (THREE.JS / PBR DIGITAL TWIN ВВЭР-1200)
// ============================================================================
const threeCtrl = {
  initialized: false,
  contextLost: false,
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  raycaster: null,
  mouseNDC: null,
  canvas: null,

  // Модель и интерактивные коллекции
  rpvModel: null,
  vverModel: null,
  envGroup: null,
  coreGroup: null,
  coreBundleInst: null,
  coreHardwareInst: null,
  coreRccaSpidersInst: null,
  coreRccaRodsInst: null,
  coreSupportBase: null,
  coreScaleRef: null,
  coreBztEnvelope: null,
  coreSelectionRing: null,
  coreRccaMap: [],
  coreLastColorSync: 0,
  tvsModel: null,
  tvsFrontRods: null,
  tvsRccaCluster: null,
  tvsScaleRef: null,
  tvsRccaCurrentLift: 0.82,
  fuelRodModel: null,
  rodPelletsSlide: null,
  rodSpringMesh: null,
  rodScaleRef: null,
  rodSlideBasePos: null,
  rodSpringBasePos: null,
  rodExplodeProgress: 0.0,
  rodExplodeTarget: 0.0,
  equipmentModel: null,
  equipmentMeshes: [],
  equipmentMaterials: {},
  detailMeshes: [],
  equipmentEnvironment: null,
  interactableMeshes: [],
  interactiveMeshes: [],
  componentGroups: {},
  pinElements: [],
  projectedVec: null,
  elapsed: 0,
  hoveredMesh: null,

  // Взрыв-схема, разрез, потоки и X-Ray
  explodedProgress: 0.0,
  explodedTarget: 0.0,
  rpvWedgeParts: [],
  rpvCutCapParts: [],
  rpvScaleRef: null,
  rpvFlowGroup: null,
  rpvFlowPulses: [],
  rpvAxisGuides: null,
  layerBaseY: null,
  origPositions: {
    vessel: 0,
    barrel: 0,
    shroud: 0,
    core: 0,
    bzt: 0
  },

  // Материалы окружения
  MATS: {},

  // Обработчики событий для destroy()
  _boundPointerDown: null,
  _boundPointerMove: null,
  _boundPointerUp: null,

  // Состояние 3D-сцены
  state: {
    viewKind: 'reactor',
    labelsVisible: true,
    uiVisible: true,
    selectedId: 'rpv',
    hoveredId: null,
    camAnimating: false,
    camTargetPos: null,
    camTargetLook: null,
    xray: false,
    exploded: false,
    rpvCutaway: false,
    rpvFlow: false,
    rpvScaleRefVisible: true,
    equipmentMode: false,
    detailId: null,
    coreLayer: 'metal',
    coreCutaway: false,
    coreShowAllRcca: false,
    coreScaleRefVisible: true,
    selectedCoreFaId: 82,
    tvsCutaway: false,
    tvsRodSyncSim: false,
    tvsRodPct: 22
  },

  // DOM оверлей
  labelsLayer: null,
  hoverTooltip: null,
  cardEl: null,
  cardTagEl: null,
  cardTitleEl: null,
  cardDescEl: null,
  cardSpecsEl: null,

  ensureInitialized() {
    if (this.initialized) return;
    this.init();
  },

  init() {
    const container = document.getElementById('threeContainer');
    const errBanner = document.getElementById('webglErrorBanner');
    const errText = document.getElementById('webglErrorText');

    if (!container) return;

    if (window.__threeLoadError || typeof THREE === 'undefined' || typeof THREE.GLTFLoader === 'undefined') {
      if (errBanner) errBanner.style.display = 'flex';
      if (errText) errText.textContent = 'Библиотека Three.js загружается или недоступна. Проверьте подключение.';
      return;
    }

    try {
      Object.values(VVER_SPECS).forEach((spec) => {
        if (Array.isArray(spec.camOffset)) spec.camOffset = new THREE.Vector3(...spec.camOffset);
        if (Array.isArray(spec.labelPos)) spec.labelPos = new THREE.Vector3(...spec.labelPos);
      });

      // Фокус ровно на геометрический центр корпуса: (0, 8.36, 0), камера: (14, 16, 20)
      this.state.camTargetPos = new THREE.Vector3(14.0, 16.0, 20.0);
      this.state.camTargetLook = new THREE.Vector3(0, 8.36, 0);

      this.projectedVec = new THREE.Vector3();
      this.raycaster = new THREE.Raycaster();
      this.mouseNDC = new THREE.Vector2();

      container.innerHTML = '';
      this.injectOverlayStyles();

      this.canvas = document.createElement('canvas');
      this.canvas.id = 'vver-3d-canvas';
      this.canvas.style.display = 'block';
      this.canvas.style.width = '100%';
      this.canvas.style.height = '100%';
      this.canvas.style.outline = 'none';
      this.canvas.style.cursor = 'grab';
      container.appendChild(this.canvas);

      this.setupDOMOverlay(container);

      // 1. Инициализация WebGLRenderer с PBR и ACES Filmic Tone Mapping
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
      const isMobile3d = this.isCompactUi();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile3d ? 1.75 : 2));
      this.renderer.setSize(container.clientWidth || 1000, container.clientHeight || 650);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      // Корпус и верхний блок — один меш GLB: при разборке их разделяет горизонтальная плоскость отсечения
      this.renderer.localClippingEnabled = true;

      // Корректная цветопередача PBR стали (#3b4252)
      if (typeof THREE.sRGBEncoding !== 'undefined') {
        this.renderer.outputEncoding = THREE.sRGBEncoding;
      }
      if (typeof this.renderer.outputColorSpace !== 'undefined') {
        this.renderer.outputColorSpace = 'srgb';
      }
      if (typeof THREE.ACESFilmicToneMapping !== 'undefined') {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.15;
      }

      // 2. Сцена и атмосферная глубина
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x070c14);
      this.scene.fog = new THREE.FogExp2(0x070c14, 0.0085);

      // 3. Камера и контроллер орбиты
      const aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
      this.camera = new THREE.PerspectiveCamera(42, aspect, 0.2, 350);
      this.camera.position.set(14.0, 16.0, 20.0);

      if (typeof THREE.OrbitControls === 'function') {
        this.controls = new THREE.OrbitControls(this.camera, this.canvas);
      } else {
        this.controls = new VVEROrbitControls(this.camera, this.canvas);
      }
      this.controls.target.set(0, 8.36, 0);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.06;
      this.controls.maxDistance = 85.0;
      this.controls.minDistance = 3.5;
      this.controls.maxPolarAngle = Math.PI * 0.72;
      this.controls.autoRotate = true;
      this.controls.autoRotateSpeed = 0.42;

      // Обработка потери/восстановления контекста WebGL
      this.canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.contextLost = true;
        if (errBanner) errBanner.style.display = 'flex';
        if (errText) errText.textContent = 'Контекст WebGL временно потерян. Ожидание восстановления...';
      }, false);

      this.canvas.addEventListener('webglcontextrestored', () => {
        this.contextLost = false;
        if (errBanner) errBanner.style.display = 'none';
      }, false);

      // 4. Освещение и окружение сцены
      this.buildMaterials();
      this.buildLighting();
      this.buildEnvironment();

      // 5. Загрузка высокоточной PBR-модели vver1200_rpv.glb через THREE.GLTFLoader
      this.loadReactorAsset();

      // 6. Интерактивные выносные 3D-пины
      this.buildCalloutPins();

      // 7. Привязка интерактивных событий мыши/касания
      this.bindEvents();

      this.initialized = true;
      this.showReactor();

      if (typeof addLog === 'function') {
        addLog('3D Digital Twin ВВЭР-1200: PBR-сцена и GLB-модель реактора успешно инициализированы.', 'ok');
      }
    } catch (err) {
      if (errBanner) errBanner.style.display = 'flex';
      if (errText) errText.textContent = 'Ошибка инициализации 3D PBR: ' + (err && err.message ? err.message : String(err));
      console.error(err);
    }
  },

  injectOverlayStyles() {
    if (document.getElementById('vver3dStyles')) return;
    const style = document.createElement('style');
    style.id = 'vver3dStyles';
    style.textContent = `
      #vver-labels-layer.hidden { opacity: 0; visibility: hidden; }
      .vver-pin {
        position: absolute; transform: translate(-50%, -100%); pointer-events: auto; cursor: pointer;
        display: flex; flex-direction: column; align-items: center;
        transition: opacity 0.2s ease, transform 0.2s ease; will-change: left, top, opacity;
      }
      .vver-pin:hover { z-index: 30; transform: translate(-50%, -100%) scale(1.06); }
      .vver-pin-badge {
        display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px;
        background: rgba(10, 17, 28, 0.88); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
        border: 1px solid rgba(0, 240, 255, 0.42); color: #eef4ff; font-size: 11px; font-weight: 600;
        letter-spacing: 0.02em; white-space: nowrap; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.55), 0 0 12px rgba(0, 240, 255, 0.14);
        transition: all 0.2s ease;
      }
      .vver-pin:hover .vver-pin-badge, .vver-pin.active .vver-pin-badge {
        background: rgba(0, 42, 66, 0.94); border-color: #00f0ff;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.7), 0 0 16px rgba(0, 240, 255, 0.45); color: #ffffff;
      }
      .vver-pin-dot {
        width: 7px; height: 7px; border-radius: 50%; background: #00f0ff; box-shadow: 0 0 8px #00f0ff; flex-shrink: 0;
      }
      .vver-pin-dot.hot { background: #ff5500; box-shadow: 0 0 8px #ff5500; }
      .vver-pin-stem { width: 1.5px; height: 16px; background: linear-gradient(to bottom, rgba(0, 240, 255, 0.85), rgba(0, 240, 255, 0.1)); }
      .vver-pin-anchor { width: 5px; height: 5px; border-radius: 50%; background: #ffffff; border: 1px solid #00f0ff; box-shadow: 0 0 6px #00f0ff; }
      /* Карточка инспектора 3D: Arctic Harbor (вьюпорт Three.js остаётся тёмным) */
      #vver-info-card {
        top: 16px; right: 16px;
        width: 325px; max-width: calc(100% - 32px); max-height: calc(100% - 32px); overflow-y: auto;
        box-sizing: border-box; padding: 12px 14px; border-radius: 8px; background: #FFFFFF;
        border: 1px solid #A9BDC9; box-shadow: 0 4px 14px rgba(8, 19, 31, 0.16); color: #08131F;
        pointer-events: auto; transition: opacity 0.25s ease, transform 0.25s ease;
        -webkit-overflow-scrolling: touch; overscroll-behavior: contain;
      }
      #vver-info-card.hidden { opacity: 0; pointer-events: none; transform: translateY(-8px) scale(0.98); display: none; }
      .vver-mobile-info-btn {
        display: none; position: absolute; right: 10px; bottom: 10px; z-index: 26;
        max-width: calc(100% - 20px); min-height: 36px; padding: 6px 12px;
        border-radius: 8px; background: rgba(255, 255, 255, 0.96); color: #08131F;
        border: 1px solid #A9BDC9; box-shadow: 0 4px 14px rgba(8, 19, 31, 0.24);
        font: inherit; font-size: 11.5px; font-weight: 700; cursor: pointer; pointer-events: auto;
        align-items: center; gap: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .vver-mobile-info-btn.hidden { display: none !important; }
      @media (max-width: 768px), (max-height: 500px) and (max-width: 960px) {
        .vver-mobile-info-btn { display: inline-flex; }
        .vver-card-close { width: 34px; height: 34px; font-size: 14px; }
        .vver-node-btn { min-height: 36px; }
      }
      @media (max-width: 768px) {
        #vver-info-card {
          top: auto; right: 8px; left: 8px; bottom: calc(8px + env(safe-area-inset-bottom, 0px));
          width: auto; max-width: none; max-height: 46%; border-radius: 10px; padding: 12px;
        }
      }
      @media (max-width: 640px) {
        .vver-pin-badge {
          font-size: 9.5px; padding: 3px 8px; gap: 5px;
          max-width: min(192px, 54vw); white-space: normal; line-height: 1.18; text-align: left; border-radius: 10px;
        }
        .vver-pin-stem { height: 10px; }
      }
      @media (max-height: 500px) and (max-width: 960px) {
        #vver-info-card {
          top: 8px; right: 8px; bottom: 8px; left: auto;
          width: 255px; max-height: none; border-radius: 8px;
        }
      }
      .vver-card-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 6px; }
      .vver-card-header > div { min-width: 0; }
      .vver-card-tag {
        display: inline-block; max-width: 100%; font-size: 10px; font-weight: 600; letter-spacing: 0.02em;
        padding: 2px 7px; border-radius: 5px; background: #E8EFF3; color: #2E4F6B; border: 1px solid #C6D5DF;
        margin-bottom: 4px; overflow-wrap: anywhere;
      }
      .vver-card-title { font-size: 14px; font-weight: 700; color: #08131F; line-height: 1.3; overflow-wrap: anywhere; }
      .vver-card-close {
        background: #FFFFFF; border: 1px solid #A9BDC9; color: #2E4F6B;
        width: 24px; height: 24px; padding: 0; border-radius: 6px; cursor: pointer; font-size: 12px; line-height: 1;
        display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.15s ease;
      }
      .vver-card-close:hover { background: #E8EFF3; border-color: #2E4F6B; color: #08131F; }
      .vver-card-desc { font-size: 11.5px; line-height: 1.45; color: #16314A; margin-bottom: 10px; }
      .vver-specs-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; border-top: 1px solid #C6D5DF; padding-top: 8px; }
      .vver-spec-item { min-width: 0; background: #E8EFF3; border: 1px solid #C6D5DF; border-radius: 6px; padding: 5px 8px; }
      .vver-node-btn { color: #08131F; font-family: inherit; font-size: 11px; font-weight: 600; text-align: left; cursor: pointer; border-color: #A9BDC9; }
      .vver-node-btn:hover { border-color: #2E4F6B; color: #16314A; background: #E8EFF3; }
      .vver-card-action-btn {
        grid-column: 1 / -1; margin-top: 2px; padding: 7px 10px; border-radius: 6px;
        background: #2E4F6B; border: 1px solid #16314A; color: #FFFFFF;
        font-family: inherit; font-size: 11.5px; font-weight: 600; cursor: pointer; text-align: center;
        transition: background 0.15s ease;
      }
      .vver-card-action-btn:hover { background: #16314A; }
      .vver-spec-label { font-size: 9.5px; color: #2E4F6B; text-transform: uppercase; letter-spacing: 0.03em; }
      .vver-spec-val { font-family: 'JetBrains Mono', monospace; font-size: 11px; font-weight: 600; color: #08131F; margin-top: 2px; overflow-wrap: anywhere; }
      #vver-hover-tooltip {
        position: absolute; pointer-events: none; z-index: 35; transform: translate(-50%, -140%);
        padding: 4px 10px; border-radius: 6px; background: rgba(8, 14, 24, 0.92);
        border: 1px solid rgba(0, 240, 255, 0.45); color: #fff; font-size: 11px; font-weight: 600;
        white-space: nowrap; opacity: 0; transition: opacity 0.15s ease;
      }
      #vver-hover-tooltip.visible { opacity: 1; }
      @media (hover: none) { #vver-hover-tooltip { display: none !important; } }
    `;
    document.head.appendChild(style);
  },

  setupDOMOverlay(container) {
    const overlay = document.createElement('div');
    overlay.id = 'threeOverlay';
    overlay.className = 'three-overlay vver-3d-overlay';
    overlay.style.position = 'absolute';
    overlay.style.inset = '0';
    overlay.style.pointerEvents = 'none';
    overlay.style.overflow = 'hidden';
    overlay.style.zIndex = '10';

    this.labelsLayer = document.createElement('div');
    this.labelsLayer.id = 'vver-labels-layer';
    this.labelsLayer.style.position = 'absolute';
    this.labelsLayer.style.inset = '0';
    this.labelsLayer.style.pointerEvents = 'none';
    overlay.appendChild(this.labelsLayer);

    const card = document.createElement('div');
    card.id = 'vver-info-card';
    card.className = 'hidden';
    card.style.position = 'absolute';
    card.innerHTML = `
      <div class="vver-card-header">
        <div>
          <span class="vver-card-tag" id="vverCardTag">ТЕХНИЧЕСКИЙ УЗЕЛ</span>
          <div class="vver-card-title" id="vverCardTitle">Название узла</div>
        </div>
        <button class="vver-card-close" id="vverCardClose" title="Закрыть карточку">✕</button>
      </div>
      <div class="vver-card-desc" id="vverCardDesc">Подробное описание узла</div>
      <div class="vver-specs-grid" id="vverCardSpecs"></div>
    `;
    overlay.appendChild(card);

    const mobileInfoBtn = document.createElement('button');
    mobileInfoBtn.type = 'button';
    mobileInfoBtn.id = 'vverMobileInfoBtn';
    mobileInfoBtn.className = 'vver-mobile-info-btn hidden';
    mobileInfoBtn.textContent = 'Карточка узла';
    mobileInfoBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cardEl.classList.remove('hidden');
      this.updateMobileCardUi();
      if (typeof sound !== 'undefined' && sound.click) sound.click(580);
    });
    overlay.appendChild(mobileInfoBtn);

    this.mobileInfoBtn = mobileInfoBtn;
    this.cardEl = card;
    this.cardTagEl = card.querySelector('#vverCardTag');
    this.cardTitleEl = card.querySelector('#vverCardTitle');
    this.cardDescEl = card.querySelector('#vverCardDesc');
    this.cardSpecsEl = card.querySelector('#vverCardSpecs');

    const closeBtn = card.querySelector('#vverCardClose');
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cardEl.classList.add('hidden');
        this.updateMobileCardUi();
      });
    }

    const hoverTt = document.createElement('div');
    hoverTt.id = 'vver-hover-tooltip';
    overlay.appendChild(hoverTt);
    this.hoverTooltip = hoverTt;

    container.appendChild(overlay);
  },

  buildMaterials() {
    this.MATS = {
      concreteSolid: new THREE.MeshStandardMaterial({
        color: 0x1e2530,
        roughness: 0.95,
        metalness: 0.05
      }),
      bioShieldMat: new THREE.MeshStandardMaterial({
        color: 0x222a36,
        roughness: 0.92,
        metalness: 0.08,
        side: THREE.DoubleSide
      }),
      supportSteelMat: new THREE.MeshStandardMaterial({
        color: 0x4a5568,
        roughness: 0.35,
        metalness: 0.90
      })
    };
  },

  buildLighting() {
    // 1. AmbientLight / HemisphereLight (мягкий холодный свет 0.6 для подсвечивания теней)
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.6);
    this.scene.add(hemiLight);

    // 2. DirectionalLight ключевой (белый свет, интенсивность 1.2, направлен под 45° сверху)
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    keyLight.position.set(16, 24, 16);
    keyLight.target.position.set(0, 8.36, 0);
    keyLight.castShadow = true;
    const shadowSz = window.innerWidth <= 768 ? 1024 : 2048;
    keyLight.shadow.mapSize.width = shadowSz;
    keyLight.shadow.mapSize.height = shadowSz;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 80;
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 26;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);
    this.scene.add(keyLight.target);

    // 3. DirectionalLight контровой (для создания четких металлических бликов на гранях и шпильках фланца)
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.95);
    rimLight.position.set(-16, 18, -16);
    rimLight.target.position.set(0, 8.36, 0);
    this.scene.add(rimLight);
    this.scene.add(rimLight.target);

    // Дополнительный мягкий заполняющий свет
    const fillLight = new THREE.DirectionalLight(0x60a5fa, 0.35);
    fillLight.position.set(-14, 8, 14);
    fillLight.target.position.set(0, 8.36, 0);
    this.scene.add(fillLight);
    this.scene.add(fillLight.target);
  },

  buildEnvironment() {
    const envGroup = new THREE.Group();
    envGroup.name = 'Containment_Environment';

    // Сетка технологической разметки на нулевой отметке
    const gridHelper = new THREE.GridHelper(48, 48, 0x1e3a5f, 0x102136);
    gridHelper.position.y = 0.0;
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.35;
    envGroup.add(gridHelper);

    // Концентрические окружности гермооболочки
    const ringRadii = [3.4, 7.5, 12.0, 16.5];
    ringRadii.forEach((r, idx) => {
      const ringGeo = new THREE.RingGeometry(r - 0.04, r + 0.04, 72);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0x00e5ff : 0x38bdf8,
        transparent: true,
        opacity: idx === 0 ? 0.35 : 0.18,
        side: THREE.DoubleSide
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 0.01;
      envGroup.add(ring);
    });

    this.scene.add(envGroup);
    this.envGroup = envGroup;
  },

  // ==========================================================================
  // РЕЖИМ «ОБОРУДОВАНИЕ РУ» (ОТДЕЛЬНАЯ МОДЕЛЬ, ЗАГРУЖАЕТСЯ ПО ЗАПРОСУ)
  // ==========================================================================
  loadEquipmentAsset() {
    if (this.equipmentModel) return Promise.resolve(this.equipmentModel);
    if (typeof THREE.GLTFLoader === 'undefined' || typeof THREE.DRACOLoader === 'undefined') {
      return Promise.reject(new Error('GLTFLoader или DRACOLoader недоступны'));
    }

    const draco = new THREE.DRACOLoader();
    draco.setDecoderPath('./vendor/three/draco/gltf/');
    const loader = new THREE.GLTFLoader();
    loader.setDRACOLoader(draco);

    return new Promise((resolve, reject) => {
      loader.load('./vver1200_primary_circuit.glb', (gltf) => {
        const model = gltf.scene;
        model.name = 'VVER1200_Primary_Circuit_GLB';
        model.scale.setScalar(EQUIPMENT_SCALE);
        model.position.y = 8.36; // центр реактора совпадает с центром корпуса основной сцены

        model.traverse((child) => {
          if (!child.isMesh) return;
          const part = EQUIPMENT_PARTS.find((p) => p.match.test(child.name));
          const id = part ? part.id : 'eq_pipes';

          // Отдельная копия на узел: подсветка не должна задевать другие узлы с тем же материалом
          const key = id + ':' + child.material.uuid;
          if (!this.equipmentMaterials[key]) {
            const material = child.material.clone();
            material.userData.componentId = id;
            material.envMapIntensity = 0.45;
            this.equipmentMaterials[key] = material;
          }
          child.material = this.equipmentMaterials[key];
          child.userData.componentId = id;

          const spec = VVER_SPECS[id];
          child.userData.tooltipInfo = {
            title: spec.title,
            sub: spec.tag,
            desc: spec.desc,
            simple: spec.desc,
            telemetry: () => `${spec.specs[0][0]}: ${spec.specs[0][1]} | ${spec.specs[1][0]}: ${spec.specs[1][1]}`
          };
          this.equipmentMeshes.push(child);
        });

        model.visible = false;
        this.scene.add(model);
        this.equipmentModel = model;
        draco.dispose();
        resolve(model);
      }, undefined, (err) => {
        draco.dispose();
        reject(err);
      });
    });
  },

  async startEquipmentOverview() {
    this.applyViewState();
    try {
      await this.loadEquipmentAsset();
      this.showOverview();
    } catch (err) {
      // Без модели оборудования (например, file://) остаётся сцена корпуса реактора
      console.warn('Не удалось загрузить модель оборудования РУ:', err);
      if (typeof addLog === 'function') addLog('3D: не удалось загрузить модель оборудования РУ.', 'warn');
      this.state.equipmentMode = false;
      this.applyViewState();
      this.selectComponent('rpv', false);
    }
  },

  isCompactUi() {
    return window.innerWidth <= 768 || (window.innerHeight <= 500 && window.innerWidth <= 960);
  },

  portraitDistanceScale() {
    if (!this.camera) return 1.0;
    const asp = this.camera.aspect || 1.0;
    if (asp >= 1.0) return 1.0;
    return Math.min(2.15, 1.05 / Math.max(0.45, asp));
  },

  updateMobileCardUi() {
    if (!this.cardEl) return;
    const isHidden = this.cardEl.classList.contains('hidden');
    if (this.mobileInfoBtn) {
      const spec = VVER_SPECS[this.state.selectedId];
      if (this.state.viewKind === 'core' && this.state.selectedCoreFaId) {
        this.mobileInfoBtn.textContent = `ТВС-2М №${this.state.selectedCoreFaId} ▴`;
      } else if (this.state.selectedId === 'eq_overview') {
        this.mobileInfoBtn.textContent = 'Узлы установки (9) ▴';
      } else if (spec) {
        this.mobileInfoBtn.textContent = `${spec.title} ▴`;
      } else {
        this.mobileInfoBtn.textContent = 'Карточка узла ▴';
      }
      this.mobileInfoBtn.classList.toggle('hidden', !isHidden);
    }
    const help = document.getElementById('threeHelpBadge');
    if (help) {
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
        help.textContent = '1 палец — вращение • 2 пальца — масштаб • нажатие — карточка';
      }
      if (sim && sim.viewMode === '3d') {
        help.style.display = (this.isCompactUi() && !isHidden) ? 'none' : 'block';
      }
    }
  },

  createDracoLoader() {
    const loader = new THREE.GLTFLoader();
    if (typeof THREE.DRACOLoader !== 'undefined') {
      const draco = new THREE.DRACOLoader();
      draco.setDecoderPath('./vendor/three/draco/gltf/');
      loader.setDRACOLoader(draco);
      return { loader, draco };
    }
    return { loader, draco: null };
  },

  // ==========================================================================
  // РЕЖИМ «АКТИВНАЯ ЗОНА»: 163 ТВС-2М + 121 ПС СУЗ (INSTANCED + LIVE SIM)
  // ==========================================================================
  loadCoreUnitAsset() {
    if (this.coreGroup) return Promise.resolve(this.coreGroup);
    if (typeof THREE.GLTFLoader === 'undefined') {
      return Promise.reject(new Error('GLTFLoader недоступен'));
    }
    const { loader, draco } = this.createDracoLoader();
    return new Promise((resolve, reject) => {
      loader.load('./vver1200_core_unit.glb', (gltf) => {
        const src = gltf.scene;
        const getPartMesh = (name) => {
          const obj = src.getObjectByName(name);
          if (!obj) return null;
          if (obj.isMesh) return obj;
          let found = null;
          obj.traverse((c) => { if (!found && c.isMesh) found = c; });
          return found;
        };

        const bundleMesh = getPartMesh('Core_FA_Bundle');
        const hardMesh = getPartMesh('Core_FA_Hardware');
        const spiderMesh = getPartMesh('Core_RCCA_Spiders');
        const rodsMesh = getPartMesh('Core_RCCA_Rods');
        const baseMesh = getPartMesh('Core_Support_Base');

        if (!bundleMesh || !hardMesh || !spiderMesh || !rodsMesh) {
          if (draco) draco.dispose();
          reject(new Error('Неполный состав vver1200_core_unit.glb'));
          return;
        }

        if ((!window.coreAssemblies || window.coreAssemblies.length !== 163) && typeof window.initCoreCartogram === 'function') {
          window.initCoreCartogram();
        }
        const assemblies = Array.isArray(window.coreAssemblies) ? window.coreAssemblies : [];
        const faCount = assemblies.length;

        const grp = new THREE.Group();
        grp.name = 'VVER1200_Core_Instanced';

        if (baseMesh) {
          const baseClone = baseMesh.clone();
          baseClone.receiveShadow = true;
          baseClone.castShadow = false;
          grp.add(baseClone);
        }

        const scaleMesh = getPartMesh('Core_Scale_Ref');
        let scaleClone = null;
        if (scaleMesh) {
          scaleClone = src.getObjectByName('Core_Scale_Ref').clone(true);
          // Выдвигаем инженерную мерную рейку (0–4,57 м + риска 1,75 м) вперёд по +Z
          scaleClone.position.set(0.0, 0.0, 1.35);
          this.decorateHeightRuler(scaleClone, -2.72, 0.0, 4.57, -1.78);
          scaleClone.visible = this.state.coreScaleRefVisible;
          grp.add(scaleClone);
        }

        const bztObj = src.getObjectByName('Core_BZT_Envelope');
        let bztClone = null;
        if (bztObj) {
          bztClone = bztObj.clone(true);
          bztClone.traverse((c) => {
            if (!c.isMesh || !c.material) return;
            c.material = c.material.clone();
            c.material.transparent = true;
            c.material.opacity = 0.28;
            c.material.depthWrite = false;
            c.castShadow = false;
          });
          bztClone.visible = false;
          grp.add(bztClone);
        }

        const makeInstMat = (srcMat, metalness, roughness) => {
          const m = srcMat ? srcMat.clone() : new THREE.MeshStandardMaterial();
          m.color.setHex(0xffffff);
          m.metalness = metalness;
          m.roughness = m.roughnessMap ? 1.0 : roughness;
          m.envMapIntensity = 0.92;
          return m;
        };

        const bundleInst = new THREE.InstancedMesh(bundleMesh.geometry, makeInstMat(bundleMesh.material, 0.85, 0.30), faCount);
        const hardInst = new THREE.InstancedMesh(hardMesh.geometry, makeInstMat(hardMesh.material, 0.94, 0.24), faCount);
        bundleInst.name = 'Core_FA_Bundle_Instanced';
        hardInst.name = 'Core_FA_Hardware_Instanced';
        bundleInst.frustumCulled = false;
        hardInst.frustumCulled = false;
        bundleInst.castShadow = true;
        bundleInst.receiveShadow = true;
        hardInst.castShadow = true;
        hardInst.receiveShadow = true;

        const rccaEntries = [];
        const dummy = new THREE.Object3D();
        const white = new THREE.Color(0xffffff);
        const sq3Half = Math.sqrt(3) * 0.5;
        const pitch = 0.236;

        assemblies.forEach((a, idx) => {
          const x = pitch * (a.q + a.r * 0.5);
          const z = pitch * sq3Half * a.r;
          a._posX3d = x;
          a._posZ3d = z;
          dummy.position.set(x, 0, z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          bundleInst.setMatrixAt(idx, dummy.matrix);
          hardInst.setMatrixAt(idx, dummy.matrix);
          bundleInst.setColorAt(idx, white);
          hardInst.setColorAt(idx, white);
          if (a.bank !== null) {
            rccaEntries.push({ instIdx: rccaEntries.length, faIdx: idx, assembly: a, x, z });
          }
        });
        bundleInst.instanceMatrix.needsUpdate = true;
        hardInst.instanceMatrix.needsUpdate = true;
        if (bundleInst.instanceColor) bundleInst.instanceColor.needsUpdate = true;
        if (hardInst.instanceColor) hardInst.instanceColor.needsUpdate = true;

        const rccaCount = Math.max(1, rccaEntries.length);
        const spiderInst = new THREE.InstancedMesh(spiderMesh.geometry, makeInstMat(spiderMesh.material, 0.92, 0.22), rccaCount);
        const rodsInst = new THREE.InstancedMesh(rodsMesh.geometry, makeInstMat(rodsMesh.material, 0.82, 0.30), rccaCount);
        spiderInst.name = 'Core_RCCA_Spiders_Instanced';
        rodsInst.name = 'Core_RCCA_Rods_Instanced';
        spiderInst.frustumCulled = false;
        rodsInst.frustumCulled = false;
        spiderInst.castShadow = true;
        rodsInst.castShadow = true;

        rccaEntries.forEach((entry) => {
          dummy.position.set(entry.x, 2.70, entry.z);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          spiderInst.setMatrixAt(entry.instIdx, dummy.matrix);
          rodsInst.setMatrixAt(entry.instIdx, dummy.matrix);
          spiderInst.setColorAt(entry.instIdx, white);
          rodsInst.setColorAt(entry.instIdx, white);
        });
        spiderInst.instanceMatrix.needsUpdate = true;
        rodsInst.instanceMatrix.needsUpdate = true;
        if (spiderInst.instanceColor) spiderInst.instanceColor.needsUpdate = true;
        if (rodsInst.instanceColor) rodsInst.instanceColor.needsUpdate = true;

        // Шестигранный контур выделения выбранной ТВС-2М (над головкой на отметке 4.61 м)
        const ringGeo = new THREE.RingGeometry(0.118, 0.136, 6);
        ringGeo.rotateX(-Math.PI / 2);
        const selRing = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
        );
        selRing.position.set(0, 4.61, 0);
        grp.add(selRing);

        grp.add(bundleInst, hardInst, spiderInst, rodsInst);
        grp.visible = false;
        this.scene.add(grp);

        this.coreGroup = grp;
        this.coreBundleInst = bundleInst;
        this.coreHardwareInst = hardInst;
        this.coreRccaSpidersInst = spiderInst;
        this.coreRccaRodsInst = rodsInst;
        this.coreSupportBase = baseMesh ? grp.children[0] : null;
        this.coreScaleRef = scaleClone;
        this.coreBztEnvelope = bztClone;
        this.coreSelectionRing = selRing;
        this.coreRccaMap = rccaEntries;

        this.updateCoreLive(true);
        if (draco) draco.dispose();
        resolve(grp);
      }, undefined, (err) => {
        if (draco) draco.dispose();
        reject(err);
      });
    });
  },

  isCoreAssemblyCut(a) {
    if (!this.state.coreCutaway) return false;
    return (a._posX3d > 0.08 && a._posZ3d > 0.08);
  },

  updateCoreLive(forceColors = false) {
    if (!this.coreGroup || !Array.isArray(window.coreAssemblies)) return;
    const assemblies = window.coreAssemblies;
    const simState = window.sim || {};
    const dummy = this._coreDummy || (this._coreDummy = new THREE.Object3D());
    const c1 = this._coreCol1 || (this._coreCol1 = new THREE.Color());
    const c2 = this._coreCol2 || (this._coreCol2 = new THREE.Color());
    const steelCol = this._coreSteelCol || (this._coreSteelCol = new THREE.Color(0xcbd5e1));

    // 1. Положение кластеров ПС СУЗ (в каждом кадре)
    // По умолчанию на номинале показываем только 6 активных кластеров рабочей группы №12;
    // все 121 появляются автоматически при АЗ-1/снижении групп 1–11 или по кнопке «Все 121 ПС СУЗ».
    const azActive = Boolean(simState.az1Tripped) || (typeof simState.groups1to9Pos === 'number' && simState.groups1to9Pos < 98);
    const showAllRcca = Boolean(this.state.coreShowAllRcca) || azActive;
    if (this.coreBztEnvelope) {
      this.coreBztEnvelope.visible = Boolean(this.state.coreShowAllRcca) && !azActive;
    }
    const getRod = typeof window.getAssemblyRodState === 'function' ? window.getAssemblyRodState : null;
    this.coreRccaMap.forEach((entry) => {
      const cut = this.isCoreAssemblyCut(entry.assembly);
      const visible = !cut && (showAllRcca || entry.assembly.bank === 12);
      const rod = getRod ? getRod(entry.assembly, simState) : { heightPct: entry.assembly.bank === 12 ? 72.4 : 100.0 };
      const liftY = (Math.max(0, Math.min(100, rod.heightPct)) / 100.0) * 3.73;
      dummy.position.set(entry.x, liftY, entry.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(visible ? 1.0 : 0.0001);
      dummy.updateMatrix();
      this.coreRccaSpidersInst.setMatrixAt(entry.instIdx, dummy.matrix);
      this.coreRccaRodsInst.setMatrixAt(entry.instIdx, dummy.matrix);
    });
    this.coreRccaSpidersInst.instanceMatrix.needsUpdate = true;
    this.coreRccaRodsInst.instanceMatrix.needsUpdate = true;

    // 2. Цвета слоёв и телеметрия (~4 Гц или при переключении слоя/разреза/выбора)
    const now = performance.now();
    if (!forceColors && now - this.coreLastColorSync < 240) return;
    this.coreLastColorSync = now;

    const layer = this.state.coreLayer || 'metal';
    const isColorLayer = layer === 'kq' || layer === 'banks';
    if (this.coreBundleInst && this.coreBundleInst.material) {
      const bm = this.coreBundleInst.material;
      bm.metalness = isColorLayer ? 0.16 : 0.85;
      bm.roughness = bm.roughnessMap ? (isColorLayer ? 1.0 : 0.95) : (isColorLayer ? 0.56 : 0.30);
      bm.envMapIntensity = isColorLayer ? 0.35 : 0.92;
    }
    if (this.coreHardwareInst && this.coreHardwareInst.material) {
      const hm = this.coreHardwareInst.material;
      hm.metalness = isColorLayer ? 0.28 : 0.94;
      hm.roughness = hm.roughnessMap ? (isColorLayer ? 1.0 : 0.92) : (isColorLayer ? 0.46 : 0.24);
      hm.envMapIntensity = isColorLayer ? 0.42 : 0.96;
    }
    const selId = this.state.selectedCoreFaId || 82;
    const updateTel = typeof window.updateAssemblyTelemetry === 'function' ? window.updateAssemblyTelemetry : null;
    const palette = window.BANK_PALETTE || {};

    assemblies.forEach((a, idx) => {
      if (updateTel) updateTel(a, simState);
      const cut = this.isCoreAssemblyCut(a);
      dummy.position.set(a._posX3d || 0, 0, a._posZ3d || 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(cut ? 0.0001 : 1.0);
      dummy.updateMatrix();
      this.coreBundleInst.setMatrixAt(idx, dummy.matrix);
      this.coreHardwareInst.setMatrixAt(idx, dummy.matrix);

      const isSel = a.id === selId;
      if (layer === 'kq') {
        const kq = a.currentKq || 1.0;
        const hex = kq >= 1.24 ? '#E11D48' : (kq >= 1.15 ? '#F59E0B' : (kq >= 0.86 ? '#0284C7' : '#38BDF8'));
        c1.set(hex);
        c2.copy(c1).lerp(steelCol, 0.35);
      } else if (layer === 'banks') {
        const st = palette[a.bank || 0];
        if (a.bank) {
          c1.set(st ? st.fill : '#94A3B8');
          c2.copy(c1).lerp(steelCol, 0.28);
        } else {
          c1.set('#CBD5E1');
          c2.set('#E2E8F0');
        }
      } else {
        // Реалистичный цвет металла: свежесть топлива слегка варьирует оттенок оболочки Э-110
        const yr = a.campaignYear || 1;
        c1.set(yr === 1 ? '#c4beb2' : (yr === 2 ? '#b8b2a6' : (yr === 3 ? '#a6a198' : '#96928a')));
        c2.set('#d2d8e0');
      }
      if (isSel) {
        c1.lerp(new THREE.Color(0x38bdf8), 0.35);
        c2.set(0x38bdf8);
      }
      c1.convertSRGBToLinear();
      c2.convertSRGBToLinear();
      this.coreBundleInst.setColorAt(idx, c1);
      this.coreHardwareInst.setColorAt(idx, c2);
    });

    this.coreBundleInst.instanceMatrix.needsUpdate = true;
    this.coreHardwareInst.instanceMatrix.needsUpdate = true;
    if (this.coreBundleInst.instanceColor) this.coreBundleInst.instanceColor.needsUpdate = true;
    if (this.coreHardwareInst.instanceColor) this.coreHardwareInst.instanceColor.needsUpdate = true;

    this.coreRccaMap.forEach((entry) => {
      const a = entry.assembly;
      if (layer === 'banks') {
        const st = palette[a.bank || 0];
        c1.set(st ? st.fill : '#64748B');
        c2.copy(c1).lerp(new THREE.Color(0x1e293b), 0.25);
      } else {
        c1.set(a.bank === 12 ? '#a78bfa' : '#dbe4ee');
        c2.set(a.bank === 12 ? '#7C3AED' : '#5b6b7f');
      }
      c1.convertSRGBToLinear();
      c2.convertSRGBToLinear();
      this.coreRccaSpidersInst.setColorAt(entry.instIdx, c1);
      this.coreRccaRodsInst.setColorAt(entry.instIdx, c2);
    });
    if (this.coreRccaSpidersInst.instanceColor) this.coreRccaSpidersInst.instanceColor.needsUpdate = true;
    if (this.coreRccaRodsInst.instanceColor) this.coreRccaRodsInst.instanceColor.needsUpdate = true;

    const selA = assemblies.find((a) => a.id === selId) || assemblies[81] || assemblies[0];
    if (selA && this.coreSelectionRing) {
      this.coreSelectionRing.visible = !this.isCoreAssemblyCut(selA);
      this.coreSelectionRing.position.set(selA._posX3d || 0, 4.61, selA._posZ3d || 0);
    }
    if (this.state.viewKind === 'core' && selA) {
      this.renderCoreAssemblyCard(selA);
    }
  },

  renderCoreAssemblyCard(a) {
    if (!this.cardEl || !a) return;
    const s = window.sim || {};
    const rod = typeof window.getAssemblyRodState === 'function'
      ? window.getAssemblyRodState(a, s)
      : { hasRod: Boolean(a.bank), heightCm: 373, depthCm: 0 };
    const grp12Cm = ((s.az1Tripped ? 0 : (typeof s.group10Pos === 'number' ? s.group10Pos : 72.4)) * 3.73).toFixed(0);
    const grpAzCm = ((s.az1Tripped ? 0 : (typeof s.groups1to9Pos === 'number' ? s.groups1to9Pos : 100.0)) * 3.73).toFixed(0);

    this.cardEl.classList.remove('hidden');
    if (this.cardTagEl) this.cardTagEl.textContent = `АКТИВНАЯ ЗОНА В-491 · ${a.fuelType || 'Z49'} (${a.campaignYear || 1}-й год)`;
    if (this.cardTitleEl) this.cardTitleEl.textContent = `ТВС-2М №${a.id} (${a.coordLabel ? a.coordLabel.split(' ')[0] : 'центр'})`;
    if (this.cardDescEl) {
      this.cardDescEl.textContent = a.bank
        ? (a.bank === 12
          ? `Регулирующая группа №12 (АРМ): высота H = ${rod.heightCm.toFixed(0)} см от низа зоны.`
          : `Группа АЗ №${a.bank}: высота H = ${rod.heightCm.toFixed(0)} см от низа зоны (при АЗ-1 падает за 1,2–4,0 с).`)
        : 'ТВС без кластера ПС СУЗ (свободные каналы под штанги).';
    }
    if (this.cardSpecsEl) {
      const rows = [
        ['Мощность / Kq', `${(a.powerMW || 19.6).toFixed(2)} МВт · ${Number(a.currentKq || 1).toFixed(3)}`],
        ['T вых / T обол', `${(a.outletTemp || 329.7).toFixed(1)} / ${(a.cladTempC || 342).toFixed(1)} °C`],
        ['Запас DNBR', `${(a.dnbr || 2.15).toFixed(2)}`],
        ['Обогащение / выг.', `${(a.enrichment || 4.9).toFixed(1)}% · ${(a.burnupMWd || 0).toFixed(1)}`],
        ['Гр. №12 (раб.)', `H = ${grp12Cm} см`],
        ['Гр. №1–11 (АЗ)', `H = ${grpAzCm} см`]
      ];
      this.cardSpecsEl.innerHTML = '';
      rows.forEach(([label, val]) => {
        const item = document.createElement('div');
        item.className = 'vver-spec-item';
        item.innerHTML = `<div class="vver-spec-label">${label}</div><div class="vver-spec-val">${val}</div>`;
        this.cardSpecsEl.appendChild(item);
      });
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vver-card-action-btn';
      btn.textContent = 'Осмотреть ТВС-2М крупно →';
      btn.addEventListener('click', () => {
        if (typeof window.setCoreSubMode === 'function') window.setCoreSubMode('tvs');
        else this.showTvs();
      });
      this.cardSpecsEl.appendChild(btn);
    }
    this.updateMobileCardUi();
  },

  selectCoreAssembly3D(faId) {
    if (!Array.isArray(window.coreAssemblies)) return;
    const target = window.coreAssemblies.find((x) => x.id === faId);
    if (!target) return;
    this.state.selectedCoreFaId = target.id;
    if (window.sim) window.sim.selectedAssemblyId = target.id;
    this.updateCoreLive(true);
  },

  setCoreLayer(layer) {
    if (!['metal', 'kq', 'banks'].includes(layer)) return;
    this.state.coreLayer = layer;
    this.updateCoreLive(true);
    this.updateToolbarButtons();
    if (typeof sound !== 'undefined' && sound.click) sound.click(560);
  },

  toggleCoreCutaway() {
    this.state.coreCutaway = !this.state.coreCutaway;
    this.updateCoreLive(true);
    this.updateToolbarButtons();
    if (typeof sound !== 'undefined' && sound.click) sound.click(540);
  },

  toggleCoreAllRcca() {
    this.state.coreShowAllRcca = !this.state.coreShowAllRcca;
    this.updateCoreLive(true);
    this.updateToolbarButtons();
    this.setPreset('iso');
    if (typeof sound !== 'undefined' && sound.click) sound.click(560);
  },

  toggleCoreScaleRef() {
    this.state.coreScaleRefVisible = !this.state.coreScaleRefVisible;
    if (this.coreScaleRef) this.coreScaleRef.visible = this.state.coreScaleRefVisible;
    if (this.tvsScaleRef) this.tvsScaleRef.visible = this.state.coreScaleRefVisible;
    if (this.rodScaleRef) this.rodScaleRef.visible = this.state.coreScaleRefVisible;
    this.updateToolbarButtons();
    if (typeof sound !== 'undefined' && sound.click) sound.click(540);
  },

  async showCore() {
    if (this.state.xray) this.setXRay(false);
    if (this.explodedTarget > 0 || this.explodedProgress > 0) this.setExploded(0, true);
    try {
      await this.loadCoreUnitAsset();
    } catch (err) {
      console.warn('Не удалось загрузить vver1200_core_unit.glb:', err);
      if (typeof addLog === 'function') addLog('3D: ошибка загрузки модели активной зоны.', 'warn');
      return;
    }
    this.state.viewKind = 'core';
    this.state.equipmentMode = false;
    this.state.detailId = null;
    if (window.sim && window.sim.selectedAssemblyId) {
      this.state.selectedCoreFaId = window.sim.selectedAssemblyId;
    }
    this.applyViewState();
    this.updateCoreLive(true);
    if (this.isCompactUi() && this.cardEl) {
      this.cardEl.classList.add('hidden');
      this.updateMobileCardUi();
    }
    this.setPreset('iso');
  },

  // ==========================================================================
  // РЕЖИМ «ТВС-2М»: ДЕТАЛЬНАЯ КАССЕТА 1:1 (vver1200_tvs2m.glb)
  // ==========================================================================
  loadTvsAsset() {
    if (this.tvsModel) return Promise.resolve(this.tvsModel);
    if (typeof THREE.GLTFLoader === 'undefined') {
      return Promise.reject(new Error('GLTFLoader недоступен'));
    }
    const { loader, draco } = this.createDracoLoader();
    return new Promise((resolve, reject) => {
      loader.load('./vver1200_tvs2m.glb', (gltf) => {
        const model = gltf.scene;
        model.name = 'VVER1200_TVS2M_GLB';
        const partMap = {
          'TVS_Tail': 'tvs_tail',
          'TVS_Head': 'tvs_head',
          'TVS_Spacer_Grids': 'tvs_grids',
          'TVS_Guide_Tubes': 'tvs_guide_tubes',
          'TVS_Central_Tube': 'tvs_guide_tubes',
          'TVS_Fuel_Rods_Back': 'tvs_fuel_rods',
          'TVS_Fuel_Rods_Front': 'tvs_fuel_rods',
          'TVS_RCCA_Cluster': 'tvs_rcca',
          'TVS_Scale_Ref': 'tvs_scale_ref'
        };
        const mapOf = (obj) => {
          for (let o = obj; o; o = o.parent) {
            if (partMap[o.name]) return partMap[o.name];
          }
          return 'tvs_overview';
        };
        model.traverse((c) => {
          if (!c.isMesh) return;
          c.castShadow = true;
          c.receiveShadow = true;
          const compId = mapOf(c);
          c.userData.componentId = compId;
          if (c.material) c.material.envMapIntensity = 0.95;
        });

        this.tvsFrontRods = model.getObjectByName('TVS_Fuel_Rods_Front');
        this.tvsRccaCluster = model.getObjectByName('TVS_RCCA_Cluster');
        this.tvsScaleRef = model.getObjectByName('TVS_Scale_Ref');
        if (this.tvsFrontRods) this.tvsFrontRods.visible = !this.state.tvsCutaway;
        if (this.tvsScaleRef) {
          this.decorateHeightRuler(this.tvsScaleRef, -1.26, 0.0, 4.57, -0.48);
          this.tvsScaleRef.visible = this.state.coreScaleRefVisible;
        }

        model.visible = false;
        this.scene.add(model);
        this.tvsModel = model;
        if (draco) draco.dispose();
        resolve(model);
      }, undefined, (err) => {
        if (draco) draco.dispose();
        reject(err);
      });
    });
  },

  toggleTvsCutaway() {
    this.state.tvsCutaway = !this.state.tvsCutaway;
    if (this.tvsFrontRods) this.tvsFrontRods.visible = !this.state.tvsCutaway;
    this.updateToolbarButtons();
    if (typeof sound !== 'undefined' && sound.click) sound.click(540);
  },

  toggleTvsRodSync() {
    this.state.tvsRodSyncSim = !this.state.tvsRodSyncSim;
    this.updateToolbarButtons();
    if (typeof sound !== 'undefined' && sound.click) sound.click(560);
  },

  setTvsRodPct(pct, fromSlider = false) {
    const val = Math.max(0, Math.min(100, Number(pct) || 0));
    if (fromSlider) this.state.tvsRodSyncSim = false;
    this.state.tvsRodPct = val;
    this.updateToolbarButtons();
  },

  async showTvs() {
    if (this.state.xray) this.setXRay(false);
    if (this.explodedTarget > 0 || this.explodedProgress > 0) this.setExploded(0, true);
    try {
      await this.loadTvsAsset();
    } catch (err) {
      console.warn('Не удалось загрузить vver1200_tvs2m.glb:', err);
      if (typeof addLog === 'function') addLog('3D: ошибка загрузки модели ТВС-2М.', 'warn');
      return;
    }
    this.state.viewKind = 'tvs';
    this.state.equipmentMode = false;
    this.state.detailId = null;
    this.applyViewState();
    this.selectComponent('tvs_overview', false);
    if (this.isCompactUi() && this.cardEl) {
      this.cardEl.classList.add('hidden');
      this.updateMobileCardUi();
    }
    this.setPreset('iso');
  },

  // ==========================================================================
  // РЕЖИМ «ТВЭЛ И UO₂»: МАКРО-РАЗРЕЗ 100× (vver1200_fuel_rod.glb)
  // ==========================================================================
  loadFuelRodAsset() {
    if (this.fuelRodModel) return Promise.resolve(this.fuelRodModel);
    if (typeof THREE.GLTFLoader === 'undefined') {
      return Promise.reject(new Error('GLTFLoader недоступен'));
    }
    const { loader, draco } = this.createDracoLoader();
    return new Promise((resolve, reject) => {
      loader.load('./vver1200_fuel_rod.glb', (gltf) => {
        const model = gltf.scene;
        model.name = 'VVER1200_FuelRod_GLB';
        const partMap = {
          'Rod_Cladding': 'rod_cladding',
          'Rod_Plug_Bottom': 'rod_plugs',
          'Rod_Plug_Top': 'rod_plugs',
          'Rod_Spring': 'rod_spring',
          'Rod_Pellets_Fixed': 'rod_pellets',
          'Rod_Pellets_Slide': 'rod_pellets',
          'Rod_Pellet_Hero': 'rod_pellet_hero',
          'Rod_Scale_Ref': 'rod_scale_aa'
        };
        const mapOf = (obj) => {
          for (let o = obj; o; o = o.parent) {
            if (partMap[o.name]) return partMap[o.name];
          }
          return 'rod_overview';
        };
        model.traverse((c) => {
          if (!c.isMesh) return;
          c.castShadow = true;
          c.receiveShadow = true;
          c.userData.componentId = mapOf(c);
          if (c.material) c.material.envMapIntensity = 0.95;
        });

        this.rodPelletsSlide = model.getObjectByName('Rod_Pellets_Slide');
        this.rodSpringMesh = model.getObjectByName('Rod_Spring');
        this.rodScaleRef = model.getObjectByName('Rod_Scale_Ref');
        if (this.rodPelletsSlide) this.rodSlideBasePos = this.rodPelletsSlide.position.clone();
        if (this.rodSpringMesh) this.rodSpringBasePos = this.rodSpringMesh.position.clone();
        if (this.rodScaleRef) {
          this.decorateMmRuler(this.rodScaleRef);
          this.rodScaleRef.visible = this.state.coreScaleRefVisible;
        }
        // Явная табличка условного разрыва длины прямо под разрывом твэла (-0.96..-0.54)
        if (!model.getObjectByName('Rod_Break_Badge')) {
          const breakBadge = this.makeScaleSprite('// разрыв ~3,88 м · L = 4,031 м', 3.40, 0.42, true, 560);
          breakBadge.name = 'Rod_Break_Badge';
          breakBadge.position.set(-0.75, 4.92, 0.12);
          model.add(breakBadge);
        }

        model.visible = false;
        this.scene.add(model);
        this.fuelRodModel = model;
        if (draco) draco.dispose();
        resolve(model);
      }, undefined, (err) => {
        if (draco) draco.dispose();
        reject(err);
      });
    });
  },

  toggleRodExplode() {
    this.rodExplodeTarget = this.rodExplodeTarget > 0.5 ? 0.0 : 1.0;
    this.updateToolbarButtons();
    if (typeof sound !== 'undefined' && sound.click) sound.click(540);
  },

  makeScaleSprite(text, scaleW, scaleH, accent = false, canvasW = 256) {
    const cv = document.createElement('canvas');
    cv.width = canvasW;
    cv.height = 64;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = accent ? 'rgba(14, 165, 233, 0.22)' : 'rgba(11, 22, 36, 0.80)';
    ctx.strokeStyle = accent ? 'rgba(56, 189, 248, 0.85)' : 'rgba(148, 163, 184, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(10, 8, canvasW - 20, 48, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent ? '#e0f2fe' : '#f1f5f9';
    ctx.font = '700 28px "JetBrains Mono", "Inter", monospace';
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
  },

  decorateHeightRuler(parent, x, z, hMax, humanMarkX) {
    if (!parent || parent.userData.scaleDecorated) return;
    parent.userData.scaleDecorated = true;
    const marks = [0, 1, 2, 3, 4, hMax];
    const lblW = humanMarkX != null && x < -2.0 ? 0.78 : 0.60;
    const lblH = humanMarkX != null && x < -2.0 ? 0.195 : 0.15;
    for (const h of marks) {
      const text = h === hMax ? '4,57 м' : `${h} м`;
      const sp = this.makeScaleSprite(text, lblW, lblH, h === hMax);
      sp.position.set(x, Math.max(0.06, h), z);
      parent.add(sp);
    }
    if (humanMarkX != null) {
      const isCore = x < -2.0;
      const spH = this.makeScaleSprite('Рост 1,75 м', isCore ? 1.05 : 0.78, isCore ? 0.21 : 0.155, true, 320);
      spH.position.set(humanMarkX, 1.75, z);
      parent.add(spH);
    }
  },

  decorateMmRuler(parent) {
    if (!parent || parent.userData.rulerDecorated) return;
    parent.userData.rulerDecorated = true;
    const cv = document.createElement('canvas');
    cv.width = 1540;
    cv.height = 96;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, cv.width - 3, cv.height - 3);
    // 15.0 ед. внутри ширины 15.4 ед. => по 20 px поля с краёв
    const pxPerMm = 1500 / 150;
    ctx.strokeStyle = '#0f172a';
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (let mm = 0; mm <= 150; mm++) {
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
    // Передняя грань линейки в Three.js: centre (0, 0.50, 0.15), depth 0.14 => front Z = 0.22
    plane.position.set(0.0, 0.50, 0.228);
    plane.userData.componentId = 'rod_scale_aa';
    parent.add(plane);
  },

  applyRodExploded(progress) {
    const k = Math.max(0, Math.min(1, progress));
    if (this.rodPelletsSlide && this.rodSlideBasePos) {
      this.rodPelletsSlide.position.set(
        this.rodSlideBasePos.x,
        this.rodSlideBasePos.y,
        this.rodSlideBasePos.z + 2.15 * k
      );
    }
  },

  async showFuelRod() {
    if (this.state.xray) this.setXRay(false);
    if (this.explodedTarget > 0 || this.explodedProgress > 0) this.setExploded(0, true);
    try {
      await this.loadFuelRodAsset();
    } catch (err) {
      console.warn('Не удалось загрузить vver1200_fuel_rod.glb:', err);
      if (typeof addLog === 'function') addLog('3D: ошибка загрузки модели твэла.', 'warn');
      return;
    }
    this.state.viewKind = 'fuelrod';
    this.state.equipmentMode = false;
    this.state.detailId = null;
    this.applyViewState();
    this.selectComponent('rod_overview', false);
    if (this.isCompactUi() && this.cardEl) {
      this.cardEl.classList.add('hidden');
      this.updateMobileCardUi();
    }
    this.setPreset('iso');
  },

  async showOverview() {
    if (this.state.xray) this.setXRay(false);
    if (this.explodedTarget > 0 || this.explodedProgress > 0) this.setExploded(0, true);

    if (!this.equipmentModel) {
      try {
        await this.loadEquipmentAsset();
      } catch (err) {
        console.warn('Не удалось загрузить модель оборудования РУ:', err);
        if (typeof addLog === 'function') addLog('3D: не удалось загрузить модель оборудования РУ.', 'warn');
        this.showReactor();
        return;
      }
    }

    this.state.viewKind = 'overview';
    this.state.equipmentMode = true;
    this.state.detailId = null;
    if (this.equipmentMeshes) {
      this.equipmentMeshes.forEach((mesh) => { mesh.visible = true; });
    }
    this.applyViewState();
    this.selectComponent('eq_overview', false);
    if (this.isCompactUi() && this.cardEl) {
      this.cardEl.classList.add('hidden');
      this.updateMobileCardUi();
    }
    this.setPreset('iso');
  },

  showReactor() {
    this.state.viewKind = 'reactor';
    this.state.equipmentMode = false;
    this.state.detailId = null;
    this.applyViewState();
    this.selectComponent('rpv', false);
    if (this.isCompactUi() && this.cardEl) {
      this.cardEl.classList.add('hidden');
      this.updateMobileCardUi();
    }
    this.setPreset('iso');
  },

  updateToolbarButtons() {
    const kind = this.state.viewKind || (this.state.equipmentMode ? 'overview' : 'reactor');
    const setAct = (id, on) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('active', Boolean(on));
    };
    setAct('btnThreeOverview', kind === 'overview');
    setAct('btnThreeReactor', kind === 'reactor');
    setAct('btnThreeCore', kind === 'core');
    setAct('btnThreeTvs', kind === 'tvs');
    setAct('btnThreeFuelRod', kind === 'fuelrod');

    const arBtn = document.getElementById('btnThreeAutoRotate');
    const arCoreBtn = document.getElementById('btnCore3DAutoRotate');
    const isAr = Boolean(this.controls && this.controls.autoRotate);
    if (arBtn) arBtn.classList.toggle('active', isAr);
    if (arCoreBtn) {
      arCoreBtn.classList.toggle('active', isAr);
      arCoreBtn.setAttribute('aria-pressed', isAr ? 'true' : 'false');
    }

    const scaleBtn = document.getElementById('btnCore3DScaleRef');
    if (scaleBtn) {
      scaleBtn.classList.toggle('active', Boolean(this.state.coreScaleRefVisible));
      scaleBtn.setAttribute('aria-pressed', this.state.coreScaleRefVisible ? 'true' : 'false');
      scaleBtn.textContent = kind === 'fuelrod' ? 'Эталон: AA + линейка' : 'Масштаб: 1,75 м';
    }

    const showGrp = (id, visible) => {
      const el = document.getElementById(id);
      if (el) el.style.display = visible ? 'flex' : 'none';
    };
    showGrp('threeExplodeGroup', kind === 'reactor');
    showGrp('threeCoreGroup', kind === 'core');
    showGrp('threeTvsGroup', kind === 'tvs');
    showGrp('threeFuelRodGroup', kind === 'fuelrod');

    if (kind === 'reactor') {
      const cutBtn = document.getElementById('btnThreeCutaway');
      if (cutBtn) {
        cutBtn.classList.toggle('active', Boolean(this.state.rpvCutaway));
        cutBtn.setAttribute('aria-pressed', this.state.rpvCutaway ? 'true' : 'false');
      }
      const exBtn = document.getElementById('btnThreeExplode');
      if (exBtn) {
        const on = this.explodedTarget > 0.5;
        exBtn.classList.toggle('active', on);
        exBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        exBtn.textContent = on ? 'Собрать' : 'Разобрать';
      }
      const xrBtn = document.getElementById('btnThreeXRay');
      if (xrBtn) {
        xrBtn.classList.toggle('active', Boolean(this.state.xray));
        xrBtn.setAttribute('aria-pressed', this.state.xray ? 'true' : 'false');
      }
      const flBtn = document.getElementById('btnThreeFlow');
      if (flBtn) {
        flBtn.classList.toggle('active', Boolean(this.state.rpvFlow));
        flBtn.setAttribute('aria-pressed', this.state.rpvFlow ? 'true' : 'false');
      }
      const scBtn = document.getElementById('btnThreeScaleRef');
      if (scBtn) {
        scBtn.classList.toggle('active', Boolean(this.state.rpvScaleRefVisible));
        scBtn.setAttribute('aria-pressed', this.state.rpvScaleRefVisible ? 'true' : 'false');
      }
    }

    if (kind === 'core') {
      setAct('btnCoreLayerMetal', this.state.coreLayer === 'metal');
      setAct('btnCoreLayerKq', this.state.coreLayer === 'kq');
      setAct('btnCoreLayerBanks', this.state.coreLayer === 'banks');
      const cutBtn = document.getElementById('btnCoreCutaway');
      if (cutBtn) {
        cutBtn.classList.toggle('active', this.state.coreCutaway);
        cutBtn.setAttribute('aria-pressed', this.state.coreCutaway ? 'true' : 'false');
      }
      const allRccaBtn = document.getElementById('btnCoreAllRcca');
      if (allRccaBtn) {
        allRccaBtn.classList.toggle('active', this.state.coreShowAllRcca);
        allRccaBtn.setAttribute('aria-pressed', this.state.coreShowAllRcca ? 'true' : 'false');
      }
    }
    if (kind === 'tvs') {
      const cutBtn = document.getElementById('btnTvsCutaway');
      if (cutBtn) {
        cutBtn.classList.toggle('active', this.state.tvsCutaway);
        cutBtn.setAttribute('aria-pressed', this.state.tvsCutaway ? 'true' : 'false');
      }
      const syncBtn = document.getElementById('btnTvsRodSync');
      if (syncBtn) {
        syncBtn.classList.toggle('active', this.state.tvsRodSyncSim);
        syncBtn.setAttribute('aria-pressed', this.state.tvsRodSyncSim ? 'true' : 'false');
      }
      const rng = document.getElementById('tvsRodRange');
      const valEl = document.getElementById('tvsRodVal');
      if (rng) rng.value = String(Math.round(this.state.tvsRodPct));
      if (valEl) valEl.textContent = `${Math.round((this.state.tvsRodPct / 100) * 373)} см`;
    }
    if (kind === 'fuelrod') {
      const exBtn = document.getElementById('btnRodExplode');
      const on = this.rodExplodeTarget > 0.5;
      if (exBtn) {
        exBtn.classList.toggle('active', on);
        exBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        exBtn.textContent = on ? 'Собрать твэл' : 'Выдвинуть таблетки';
      }
    }
  },

  // Отдельный экран узла. Реактор открывает подробную сцену корпуса,
  // остальные узлы показываются по одному экземпляру из группы.
  showNode(componentId) {
    if (!this.equipmentModel || !VVER_SPECS[componentId]) return;
    this.state.detailId = componentId;

    if (componentId === 'eq_reactor') {
      this.showReactor();
    } else {
      const node = this.equipmentMeshes.find((mesh) => mesh.userData.componentId === componentId);
      if (!node) return;
      // Петля ГЦТ состоит из двух мешей: горячей и холодной нитки с одним номером
      const loopNumber = componentId === 'eq_loop' ? node.name.slice(-2) : null;
      this.detailMeshes = this.equipmentMeshes.filter((mesh) => mesh === node
        || (loopNumber && mesh.userData.componentId === componentId && mesh.name.endsWith(loopNumber)));
      this.state.equipmentMode = true;
      this.equipmentMeshes.forEach((mesh) => { mesh.visible = this.detailMeshes.includes(mesh); });
      this.applyViewState();
      this.selectComponent(componentId, false);
      this.frameNode();
    }
    if (typeof sound !== 'undefined' && sound.click) sound.click(560);
  },

  frameNode() {
    if (!this.detailMeshes.length) return;
    this.equipmentModel.updateMatrixWorld(true);
    const box = new THREE.Box3();
    this.detailMeshes.forEach((mesh) => box.expandByObject(mesh));
    const center = box.getCenter(new THREE.Vector3());
    const radius = box.getSize(new THREE.Vector3()).length() / 2;
    const halfFovTan = Math.tan((this.camera.fov * Math.PI) / 360);
    const distance = (radius / (halfFovTan * Math.min(1, this.camera.aspect))) * 1.15;

    this.state.camTargetLook.copy(center);
    this.state.camTargetPos.copy(center).add(new THREE.Vector3(0.6, 0.4, 0.7).normalize().multiplyScalar(distance));
    this.state.camAnimating = true;
    this.updateHudZoom();
  },

  // Карта отражений: без неё металлы с высоким metalness выглядят почти чёрными
  getEquipmentEnvironment() {
    if (this.equipmentEnvironment || !this.renderer) return this.equipmentEnvironment;

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x475569);
    const panel = (color, y, size) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
      );
      mesh.position.y = y;
      mesh.rotation.x = Math.PI / 2;
      envScene.add(mesh);
    };
    panel(0xffffff, 6, 8);
    panel(0x0f172a, -6, 14);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.equipmentEnvironment = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
    return this.equipmentEnvironment;
  },

  // Карта отражений сцены корпуса: две высокие светлые полосы по бокам и мягкий верх —
  // на цилиндре корпуса появляются вертикальные блики, как у металла на фото, вместо ровной серости
  getReactorEnvironment() {
    if (this.reactorEnvironment || !this.renderer) return this.reactorEnvironment;
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x1c232d);
    const strip = (color, x, z, w, h, rotY) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
      );
      mesh.position.set(x, 0, z);
      mesh.rotation.y = rotY;
      envScene.add(mesh);
    };
    strip(0xffffff, -7, 2, 2.2, 16, Math.PI / 2);     // левая полоса
    strip(0xdfe8f2, 7, -2, 2.2, 16, -Math.PI / 2);    // правая полоса
    strip(0x8fa3b8, 0, -8, 10, 4, 0);                 // мягкий задний свет
    const top = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ color: 0x9aa9ba, side: THREE.DoubleSide }));
    top.position.y = 7;
    top.rotation.x = Math.PI / 2;
    envScene.add(top);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.reactorEnvironment = pmrem.fromScene(envScene, 0.03).texture;
    pmrem.dispose();
    return this.reactorEnvironment;
  },

  applyViewState() {
    const kind = this.state.viewKind || (this.state.equipmentMode ? 'overview' : 'reactor');
    const { equipmentMode, detailId } = this.state;
    const isOverview = kind === 'overview' && !detailId;
    const isReactor = kind === 'reactor';

    if (this.equipmentModel) this.equipmentModel.visible = kind === 'overview';
    if (this.rpvModel) this.rpvModel.visible = isReactor;
    if (this.coreGroup) this.coreGroup.visible = kind === 'core';
    if (this.tvsModel) this.tvsModel.visible = kind === 'tvs';
    if (this.fuelRodModel) this.fuelRodModel.visible = kind === 'fuelrod';
    if (this.envGroup) this.envGroup.visible = isReactor;

    if (this.scene) {
      this.scene.fog = isReactor ? new THREE.FogExp2(0x070c14, 0.0085) : null;
      this.scene.environment = (kind === 'overview') ? this.getEquipmentEnvironment() : this.getReactorEnvironment();
      if (this.renderer) {
        this.renderer.toneMappingExposure = kind === 'overview' ? 0.72 : (kind === 'core' ? 0.88 : (kind === 'reactor' ? 0.95 : 1.05));
      }
    }
    if (this.controls) {
      this.controls.minDistance = kind === 'tvs' ? 0.8 : (kind === 'fuelrod' ? 2.6 : (kind === 'core' ? 1.8 : 3.5));
      this.controls.maxDistance = kind === 'overview' ? 130.0 : (kind === 'reactor' ? 120.0 : 32.0);
    }

    (this.pinElements || []).forEach((pin) => {
      pin.el.style.display = (pin.mode === kind) ? 'flex' : 'none';
    });
    this.updateLabelsVisibility();
    this.setEquipmentHighlight(null);
    this.state.hoveredId = null;
    if (this.canvas) this.canvas.style.cursor = 'grab';
    if (this.hoverTooltip) this.hoverTooltip.classList.remove('visible');

    this.updateToolbarButtons();

    const help = document.getElementById('threeHelpBadge');
    if (help) {
      const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      const baseHelp = isCoarse ? '1 палец — вращение • 2 пальца — масштаб и сдвиг' : 'ЛКМ — вращение • ПКМ — сдвиг • колесо — масштаб';
      const tail = isOverview ? (isCoarse ? ' • касание узла — отдельный экран' : ' • клик по узлу — отдельный экран')
        : (kind === 'core' ? ' • клик по ТВС — паспорт' : (kind === 'reactor' || kind === 'tvs' || kind === 'fuelrod' ? ' • клик по узлу — карточка' : ''));
      help.textContent = baseHelp + tail;
    }
  },

  setEquipmentHighlight(componentId) {
    Object.values(this.equipmentMaterials).forEach((mat) => {
      const on = mat.userData.componentId === componentId;
      mat.emissive.setHex(on ? 0x0284c7 : 0x000000);
      mat.emissiveIntensity = on ? 0.45 : 0;
    });
  },

  updateLabelsVisibility() {
    if (!this.labelsLayer) return;
    const kind = this.state.viewKind || 'reactor';
    const show = this.state.labelsVisible && (kind === 'reactor' || kind === 'tvs' || kind === 'fuelrod');
    this.labelsLayer.classList.toggle('hidden', !show);
  },

  raycastMeshes() {
    const kind = this.state.viewKind || (this.state.equipmentMode ? 'overview' : 'reactor');
    if (kind === 'overview') return this.state.detailId ? [] : this.equipmentMeshes;
    if (kind === 'core') {
      const arr = [];
      if (this.coreBundleInst) arr.push(this.coreBundleInst);
      if (this.coreHardwareInst) arr.push(this.coreHardwareInst);
      return arr;
    }
    if (kind === 'tvs') return this.tvsModel ? [this.tvsModel] : [];
    if (kind === 'fuelrod') return this.fuelRodModel ? [this.fuelRodModel] : [];
    return this.interactableMeshes;
  },

  loadReactorAsset() {
    if (typeof THREE.GLTFLoader === 'undefined') {
      console.warn('THREE.GLTFLoader не найден! Ожидание загрузки скрипта...');
      return;
    }

    const loader = new THREE.GLTFLoader();
    if (typeof THREE.DRACOLoader !== 'undefined') {
      // Модель собрана скриптом docs/blender/vver1200_reactor_v491.py со сжатием Draco
      const draco = new THREE.DRACOLoader();
      draco.setDecoderPath('./vendor/three/draco/gltf/');
      loader.setDRACOLoader(draco);
    }
    loader.load(
      './vver1200_rpv.glb?v=20261221a',
      (gltf) => {
        const model = gltf.scene;
        model.name = 'VVER1200_RPV_GLB';
        // Основание днища модели расположено в Z=0 (в Three.js это Y=0)
        model.position.set(0, 0, 0);

        // 1. Идентификация 6 узлов реактора и мерной рейки
        window.vverModel = {
          root: gltf.scene,
          vessel: gltf.scene.getObjectByName('RPV_Vessel'),
          barrel: gltf.scene.getObjectByName('RPV_Core_Barrel'),
          shroud: gltf.scene.getObjectByName('RPV_Core_Shroud'),
          core: gltf.scene.getObjectByName('RPV_Core_Assemblies'),
          bzt: gltf.scene.getObjectByName('RPV_BZT'),
          upper: gltf.scene.getObjectByName('RPV_Upper_Block'),
          scaleRef: gltf.scene.getObjectByName('RPV_Scale_Ref')
        };
        this.vverModel = window.vverModel;
        this.rpvWedgeParts = [];
        this.rpvCutCapParts = [];
        this.rpvScaleRef = window.vverModel.scaleRef || null;

        // Сохранение исходных отметок по высоте
        this.origPositions = {
          vessel: window.vverModel.vessel ? window.vverModel.vessel.position.y : 0,
          barrel: window.vverModel.barrel ? window.vverModel.barrel.position.y : 0,
          shroud: window.vverModel.shroud ? window.vverModel.shroud.position.y : 0,
          core: window.vverModel.core ? window.vverModel.core.position.y : 0,
          bzt: window.vverModel.bzt ? window.vverModel.bzt.position.y : 0
        };

        const specMap = {
          'RPV_Vessel': { id: 'rpv', spec: VVER_SPECS.rpv },
          'RPV_Core_Barrel': { id: 'barrel', spec: VVER_SPECS.barrel },
          'RPV_Core_Shroud': { id: 'shroud', spec: VVER_SPECS.shroud },
          'RPV_Core_Assemblies': { id: 'core', spec: VVER_SPECS.core },
          'RPV_BZT': { id: 'bzt', spec: VVER_SPECS.bzt },
          'RPV_Upper_Block': { id: 'upper_block', spec: VVER_SPECS.upper_block }
        };
        // Меш с несколькими материалами приходит из GLB группой примитивов: узел ищем по предку
        const mappingOf = (obj) => {
          for (let o = obj; o; o = o.parent) {
            if (specMap[o.name]) return specMap[o.name];
          }
          return { id: 'rpv', spec: VVER_SPECS.rpv };
        };
        const isCutCapObj = (obj) => {
          for (let o = obj; o; o = o.parent) {
            if (/_CutCap($|_)/.test(o.name)) return true;
          }
          return false;
        };
        const isWedgeObj = (obj) => {
          for (let o = obj; o; o = o.parent) {
            if (/_Wedge($|_)/.test(o.name)) return true;
          }
          return false;
        };
        const isScaleObj = (obj) => {
          for (let o = obj; o; o = o.parent) {
            if (o.name === 'RPV_Scale_Ref') return true;
          }
          return false;
        };

        model.traverse((child) => {
          if (child.name && /_Wedge$/.test(child.name)) this.rpvWedgeParts.push(child);
          if (child.name && /_CutCap$/.test(child.name)) this.rpvCutCapParts.push(child);
          if (child.isMesh) {
            if (isScaleObj(child)) {
              child.castShadow = false;
              child.receiveShadow = true;
              if (child.material) child.material.envMapIntensity = 0.85;
              return;
            }
            if (isWedgeObj(child) && !this.rpvWedgeParts.includes(child)) {
              this.rpvWedgeParts.push(child);
            }
            if (isCutCapObj(child) && !this.rpvCutCapParts.includes(child)) {
              this.rpvCutCapParts.push(child);
            }
            child.castShadow = true;
            child.receiveShadow = true;
            if (child.material) {
              child.material.envMapIntensity = isCutCapObj(child) ? 1.05 : 0.92;
            }

            const mapping = mappingOf(child);
            const compSpec = mapping.spec || VVER_SPECS.rpv;

            child.userData.componentId = mapping.id;
            child.userData.isCutCap = isCutCapObj(child);
            child.userData.tooltipInfo = {
              title: compSpec.title,
              sub: compSpec.tag,
              desc: compSpec.desc,
              simple: compSpec.desc,
              telemetry: () => (compSpec.specs && compSpec.specs.length >= 2)
                ? `${compSpec.specs[0][0]}: ${compSpec.specs[0][1]} | ${compSpec.specs[1][0]}: ${compSpec.specs[1][1]}`
                : compSpec.title
            };

            if (child.material && !child.userData.origProps) {
              const mat = child.material;
              child.userData.origProps = {
                transparent: Boolean(mat.transparent),
                opacity: typeof mat.opacity === 'number' ? mat.opacity : 1.0,
                depthWrite: mat.depthWrite !== undefined ? mat.depthWrite : true,
                colorHex: mat.color ? mat.color.getHex() : 0x8c96a4,
                roughness: mat.roughness !== undefined ? mat.roughness : 0.30,
                metalness: mat.metalness !== undefined ? mat.metalness : 0.88,
                renderOrder: child.renderOrder || 0
              };
            }

            this.interactableMeshes.push(child);
            this.interactiveMeshes.push(child);
          }
        });

        this.componentGroups['rpv'] = window.vverModel.vessel ? [window.vverModel.vessel] : [model];
        if (window.vverModel.barrel) this.componentGroups['barrel'] = [window.vverModel.barrel];
        if (window.vverModel.shroud) this.componentGroups['shroud'] = [window.vverModel.shroud];
        if (window.vverModel.core) this.componentGroups['core'] = [window.vverModel.core];
        if (window.vverModel.bzt) this.componentGroups['bzt'] = [window.vverModel.bzt];
        if (window.vverModel.upper) this.componentGroups['upper_block'] = [window.vverModel.upper];

        if (this.rpvScaleRef) {
          this.decorateRpvHeightRuler(this.rpvScaleRef);
          this.rpvScaleRef.visible = Boolean(this.state.rpvScaleRefVisible);
        }
        this.buildReactorFlowGroup(model);
        this.buildExplodeGuides(model);

        this.rpvModel = model;
        const activeKind = this.state.viewKind || (this.state.equipmentMode ? 'overview' : 'reactor');
        model.visible = activeKind === 'reactor';
        this.scene.add(model);
        this.prepareExplodeLayers();
        this.syncRpvCutawayVisibility();
        this.syncRpvFlowVisibility();

        if (this.state.xray) {
          this.setXRay(true);
        }
        if (this.explodedProgress > 0 || this.explodedTarget > 0) {
          this.applyExploded(this.explodedProgress);
        }

        if (typeof addLog === 'function') {
          addLog('3D Digital Twin: Pure CAD модель реактора vver1200_rpv.glb загружена (разрез, ППР, рентген, потоки).', 'ok');
        }
      },
      undefined,
      (err) => {
        console.warn('Локальная загрузка GLB ограничена песочницей браузера (file:///), активирован автономный PBR-реактор В-491:', err);
        this.buildProceduralReactor();
      }
    );
  },

  buildProceduralReactor() {
    const model = new THREE.Group();
    model.name = 'VVER1200_RPV_PROCEDURAL';
    model.position.set(0, 0, 0);

    // 1. Корпус реактора (RPV_Vessel)
    const vesselGroup = new THREE.Group();
    vesselGroup.name = 'RPV_Vessel';

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x3b4252,
      roughness: 0.35,
      metalness: 0.85
    });

    // Цилиндрическая обечайка корпуса (диаметр 4.626 м, радиус 2.313 м, высота 11.2 м)
    const bodyGeo = new THREE.CylinderGeometry(2.313, 2.313, 10.5, 64, 1, false);
    const bodyMesh = new THREE.Mesh(bodyGeo, steelMat);
    bodyMesh.position.y = 6.2;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    vesselGroup.add(bodyMesh);

    // Главный упорный фланец корпуса (радиус 2.70 м, отметка Y=11.45 м)
    const flangeGeo = new THREE.CylinderGeometry(2.70, 2.70, 0.95, 64);
    const flangeMesh = new THREE.Mesh(flangeGeo, steelMat);
    flangeMesh.position.y = 11.45;
    flangeMesh.castShadow = true;
    flangeMesh.receiveShadow = true;
    vesselGroup.add(flangeMesh);

    // 54 шпильки главного разъема М170×54
    const studMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.9 });
    for (let s = 0; s < 28; s++) {
      const sa = (s / 28) * Math.PI * 2;
      const studGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.85, 16);
      const stud = new THREE.Mesh(studGeo, studMat);
      stud.position.set(Math.cos(sa) * 2.52, 11.95, Math.sin(sa) * 2.52);
      vesselGroup.add(stud);
    }

    // Верхняя сферическая крышка реактора (отметка Y=12.2 м до 15.0 м)
    const headGeo = new THREE.SphereGeometry(2.40, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.42);
    const headMesh = new THREE.Mesh(headGeo, steelMat);
    headMesh.position.y = 11.8;
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    vesselGroup.add(headMesh);

    // 8 патрубков Ду-850 (4 горячих на отметке Y=8.0 м, 4 холодных на отметке Y=8.8 м)
    const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x2e3440, roughness: 0.35, metalness: 0.85 });
    for (let i = 0; i < 4; i++) {
      const na = (i / 4) * Math.PI * 2 + Math.PI / 8;
      // Горячий патрубок
      const hotGeo = new THREE.CylinderGeometry(0.52, 0.52, 1.4, 24);
      hotGeo.rotateZ(Math.PI / 2);
      hotGeo.rotateY(-na);
      const hotNozzle = new THREE.Mesh(hotGeo, nozzleMat);
      hotNozzle.position.set(Math.cos(na) * 2.8, 8.0, Math.sin(na) * 2.8);
      vesselGroup.add(hotNozzle);

      // Холодный патрубок
      const coldGeo = new THREE.CylinderGeometry(0.52, 0.52, 1.4, 24);
      coldGeo.rotateZ(Math.PI / 2);
      coldGeo.rotateY(-(na + Math.PI / 4));
      const coldNozzle = new THREE.Mesh(coldGeo, nozzleMat);
      coldNozzle.position.set(Math.cos(na + Math.PI / 4) * 2.8, 8.8, Math.sin(na + Math.PI / 4) * 2.8);
      vesselGroup.add(coldNozzle);
    }

    model.add(vesselGroup);

    // 2. Внутрикорпусная шахта (RPV_Core_Barrel)
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.75 });
    const barrelGeo = new THREE.CylinderGeometry(1.85, 1.85, 9.8, 48, 1, true);
    const barrelMesh = new THREE.Mesh(barrelGeo, barrelMat);
    barrelMesh.name = 'RPV_Core_Barrel';
    barrelMesh.position.y = 6.2;
    barrelMesh.castShadow = true;
    model.add(barrelMesh);

    // 3. Выгородка активной зоны (RPV_Core_Shroud)
    const shroudMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.7 });
    const shroudGeo = new THREE.CylinderGeometry(1.65, 1.65, 4.2, 12, 1, true);
    const shroudMesh = new THREE.Mesh(shroudGeo, shroudMat);
    shroudMesh.name = 'RPV_Core_Shroud';
    shroudMesh.position.y = 5.2;
    shroudMesh.castShadow = true;
    model.add(shroudMesh);

    // 4. Активная зона 163 ТВС-2М (RPV_Core_Assemblies)
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.28,
      metalness: 0.65,
      emissive: 0x78350f,
      emissiveIntensity: 0.35
    });
    const coreGeo = new THREE.CylinderGeometry(1.58, 1.58, 3.73, 18);
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.name = 'RPV_Core_Assemblies';
    coreMesh.position.y = 5.2;
    coreMesh.castShadow = true;
    model.add(coreMesh);

    // 5. Блок защитных труб (RPV_BZT)
    const bztGroup = new THREE.Group();
    bztGroup.name = 'RPV_BZT';
    const bztMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.8 });
    const bztPlateGeo = new THREE.CylinderGeometry(1.78, 1.78, 0.4, 32);
    const bztPlate = new THREE.Mesh(bztPlateGeo, bztMat);
    bztPlate.position.y = 7.4;
    bztGroup.add(bztPlate);

    // Направляющие трубы СУЗ
    for (let r = 0; r < 24; r++) {
      const ra = (r / 24) * Math.PI * 2;
      const rad = 0.5 + (r % 3) * 0.45;
      const tubeGeo = new THREE.CylinderGeometry(0.045, 0.045, 4.2, 12);
      const tube = new THREE.Mesh(tubeGeo, bztMat);
      tube.position.set(Math.cos(ra) * rad, 9.6, Math.sin(ra) * rad);
      bztGroup.add(tube);
    }
    model.add(bztGroup);

    // Регистрация в реестре 5 узлов
    window.vverModel = {
      root: model,
      vessel: vesselGroup,
      barrel: barrelMesh,
      shroud: shroudMesh,
      core: coreMesh,
      bzt: bztGroup
    };
    this.vverModel = window.vverModel;

    this.origPositions = {
      vessel: 0,
      barrel: 6.2,
      shroud: 5.2,
      core: 5.2,
      bzt: 0
    };

    const specMap = {
      'RPV_Vessel': { id: 'rpv', spec: VVER_SPECS.rpv },
      'RPV_Core_Barrel': { id: 'barrel', spec: VVER_SPECS.barrel },
      'RPV_Core_Shroud': { id: 'shroud', spec: VVER_SPECS.shroud },
      'RPV_Core_Assemblies': { id: 'core', spec: VVER_SPECS.core },
      'RPV_BZT': { id: 'bzt', spec: VVER_SPECS.bzt }
    };

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        let compId = 'rpv';
        let compSpec = VVER_SPECS.rpv;
        if (child.name in specMap) {
          compId = specMap[child.name].id;
          compSpec = specMap[child.name].spec;
        } else if (child.parent && child.parent.name in specMap) {
          compId = specMap[child.parent.name].id;
          compSpec = specMap[child.parent.name].spec;
        }

        child.userData.componentId = compId;
        child.userData.tooltipInfo = {
          title: compSpec.title,
          sub: compSpec.tag,
          desc: compSpec.desc,
          simple: compSpec.desc,
          telemetry: () => (compSpec.specs && compSpec.specs.length >= 2)
            ? `${compSpec.specs[0][0]}: ${compSpec.specs[0][1]} | ${compSpec.specs[1][0]}: ${compSpec.specs[1][1]}`
            : compSpec.title
        };

        if (child.material && !child.userData.origProps) {
          const mat = child.material;
          child.userData.origProps = {
            transparent: Boolean(mat.transparent),
            opacity: typeof mat.opacity === 'number' ? mat.opacity : 1.0,
            depthWrite: mat.depthWrite !== undefined ? mat.depthWrite : true,
            colorHex: mat.color ? mat.color.getHex() : 0x3b4252,
            roughness: mat.roughness !== undefined ? mat.roughness : 0.35,
            metalness: mat.metalness !== undefined ? mat.metalness : 0.85,
            renderOrder: child.renderOrder || 0
          };
        }

        this.interactableMeshes.push(child);
        this.interactiveMeshes.push(child);
      }
    });

    this.componentGroups['rpv'] = [vesselGroup];
    this.componentGroups['barrel'] = [barrelMesh];
    this.componentGroups['shroud'] = [shroudMesh];
    this.componentGroups['core'] = [coreMesh];
    this.componentGroups['bzt'] = [bztGroup];

    this.rpvModel = model;
    model.visible = !this.state.equipmentMode;
    this.scene.add(model);
    this.prepareExplodeLayers();

    if (this.state.xray) {
      this.setXRay(true);
    }
    if (this.explodedProgress > 0 || this.explodedTarget > 0) {
      this.applyExploded(this.explodedProgress);
    }

    const errBanner = document.getElementById('webglErrorBanner');
    if (errBanner) errBanner.style.display = 'none';

    if (typeof addLog === 'function') {
      addLog('3D Digital Twin: Модель реактора ВВЭР-1200 активирована (автономный процедурный PBR-режим 5 узлов ВКУ).', 'ok');
    }
  },

  buildCalloutPins() {
    if (!this.labelsLayer) return;
    this.labelsLayer.innerHTML = '';
    this.pinElements = [];

    Object.entries(VVER_SPECS).forEach(([id, data]) => {
      if (data.showPin === false) return;
      const pinEl = document.createElement('div');
      pinEl.className = 'vver-pin';
      pinEl.dataset.componentId = id;

      const badge = document.createElement('div');
      badge.className = 'vver-pin-badge';

      const dot = document.createElement('span');
      dot.className = 'vver-pin-dot' + (data.hot ? ' hot' : '');

      const text = document.createElement('span');
      text.textContent = data.title;

      badge.appendChild(dot);
      badge.appendChild(text);

      const stem = document.createElement('div');
      stem.className = 'vver-pin-stem';

      const anchor = document.createElement('div');
      anchor.className = 'vver-pin-anchor';

      pinEl.appendChild(badge);
      pinEl.appendChild(stem);
      pinEl.appendChild(anchor);

      pinEl.addEventListener('click', (e) => {
        e.stopPropagation();
        this.focusOnNode(id);
      });

      this.labelsLayer.appendChild(pinEl);
      this.pinElements.push({ id, mode: data.mode || 'reactor', el: pinEl, baseWorldPos: data.labelPos.clone() });
    });
  },

  bindEvents() {
    if (!this.canvas) return;

    let pointerDownPos = { x: 0, y: 0 };

    this._boundPointerDown = (e) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
      this.state.camAnimating = false;
    };

    this._boundPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      const rect = this.canvas.getBoundingClientRect();
      this.mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.mouseNDC, this.camera);
      const hits = this.filterClipHits(this.raycaster.intersectObjects(this.raycastMeshes(), true));
      const kind = this.state.viewKind || 'reactor';

      if (hits.length > 0) {
        if (kind === 'core' && typeof hits[0].instanceId === 'number' && Array.isArray(window.coreAssemblies)) {
          const a = window.coreAssemblies[hits[0].instanceId];
          if (a) {
            this.state.hoveredId = 'core_fa_' + a.id;
            this.canvas.style.cursor = 'pointer';
            if (this.hoverTooltip) {
              const bankTxt = a.bank ? (a.bank === 12 ? 'Гр. 12 (раб.)' : `Гр. ${a.bank} (АЗ)`) : 'без ОР СУЗ';
              this.hoverTooltip.textContent = `ТВС-2М №${a.id} · Kq ${Number(a.currentKq || 1).toFixed(2)} · ${bankTxt}`;
              this.hoverTooltip.style.left = `${e.clientX - rect.left}px`;
              this.hoverTooltip.style.top = `${e.clientY - rect.top}px`;
              this.hoverTooltip.classList.add('visible');
            }
            return;
          }
        }
        const compId = hits[0].object.userData.componentId;
        if (compId && VVER_SPECS[compId]) {
          if (this.state.equipmentMode && this.state.hoveredId !== compId) this.setEquipmentHighlight(compId);
          this.state.hoveredId = compId;
          this.canvas.style.cursor = 'pointer';
          if (this.hoverTooltip) {
            this.hoverTooltip.textContent = VVER_SPECS[compId].title;
            this.hoverTooltip.style.left = `${e.clientX - rect.left}px`;
            this.hoverTooltip.style.top = `${e.clientY - rect.top}px`;
            this.hoverTooltip.classList.add('visible');
          }
          return;
        }
      }

      if (this.state.hoveredId !== null) {
        this.state.hoveredId = null;
        if (this.state.equipmentMode) this.setEquipmentHighlight(null);
        this.canvas.style.cursor = 'grab';
        if (this.hoverTooltip) this.hoverTooltip.classList.remove('visible');
      }
    };

    this._boundPointerUp = (e) => {
      if (this.controls && this.controls.wasMultiTouch) return;
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist > 6) return;

      const rect = this.canvas.getBoundingClientRect();
      this.mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.mouseNDC, this.camera);
      const hits = this.filterClipHits(this.raycaster.intersectObjects(this.raycastMeshes(), true));
      const kind = this.state.viewKind || 'reactor';
      if (hits.length > 0) {
        if (kind === 'core' && typeof hits[0].instanceId === 'number' && Array.isArray(window.coreAssemblies)) {
          const a = window.coreAssemblies[hits[0].instanceId];
          if (a) {
            this.selectCoreAssembly3D(a.id);
            if (typeof sound !== 'undefined' && sound.click) sound.click(620);
          }
          return;
        }
        const compId = hits[0].object.userData.componentId;
        if (compId) {
          if (this.state.equipmentMode) this.showNode(compId);
          else this.selectComponent(compId, true);
        }
      }
    };

    this.canvas.addEventListener('pointerdown', this._boundPointerDown);
    this.canvas.addEventListener('pointermove', this._boundPointerMove);
    this.canvas.addEventListener('pointerup', this._boundPointerUp);

    const bindClick = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };
    bindClick('btnThreeOverview', () => {
      this.showOverview();
      if (typeof sound !== 'undefined' && sound.click) sound.click(580);
    });
    bindClick('btnThreeReactor', () => {
      this.showReactor();
      if (typeof sound !== 'undefined' && sound.click) sound.click(580);
    });
    bindClick('btnThreeCore', () => {
      this.showCore();
      if (typeof sound !== 'undefined' && sound.click) sound.click(580);
    });
    bindClick('btnThreeTvs', () => {
      this.showTvs();
      if (typeof sound !== 'undefined' && sound.click) sound.click(580);
    });
    bindClick('btnThreeFuelRod', () => {
      this.showFuelRod();
      if (typeof sound !== 'undefined' && sound.click) sound.click(580);
    });
    bindClick('btnThreeAutoRotate', () => this.toggleAutoRotate());
    bindClick('btnCore3DAutoRotate', () => this.toggleAutoRotate());
    bindClick('btnCore3DScaleRef', () => this.toggleCoreScaleRef());
    bindClick('btnThreeCutaway', () => this.toggleRpvCutaway());
    bindClick('btnThreeExplode', () => this.toggleExploded());
    bindClick('btnThreeXRay', () => this.toggleXRay());
    bindClick('btnThreeFlow', () => this.toggleRpvFlow());
    bindClick('btnThreeScaleRef', () => this.toggleRpvScaleRef());

    bindClick('btnCoreLayerMetal', () => this.setCoreLayer('metal'));
    bindClick('btnCoreLayerKq', () => this.setCoreLayer('kq'));
    bindClick('btnCoreLayerBanks', () => this.setCoreLayer('banks'));
    bindClick('btnCoreCutaway', () => this.toggleCoreCutaway());
    bindClick('btnCoreAllRcca', () => this.toggleCoreAllRcca());

    bindClick('btnTvsCutaway', () => this.toggleTvsCutaway());
    bindClick('btnTvsRodSync', () => this.toggleTvsRodSync());
    const tvsRodRange = document.getElementById('tvsRodRange');
    if (tvsRodRange) {
      tvsRodRange.addEventListener('input', () => this.setTvsRodPct(Number(tvsRodRange.value), true));
    }
    bindClick('btnRodExplode', () => this.toggleRodExplode());

    const explodeRange = document.getElementById('threeExplodeRange');
    if (explodeRange) {
      explodeRange.addEventListener('input', () => this.setExploded(Number(explodeRange.value) / 100));
    }
  },

  updateInfoCard(componentId) {
    const info = VVER_SPECS[componentId];
    if (!info || !this.cardEl) return;

    this.cardEl.classList.remove('hidden');
    if (this.cardTagEl) this.cardTagEl.textContent = info.tag;
    if (this.cardTitleEl) this.cardTitleEl.textContent = info.title;
    if (this.cardDescEl) this.cardDescEl.textContent = info.desc;

    if (this.cardSpecsEl) {
      this.cardSpecsEl.innerHTML = '';
      info.specs.forEach(([label, val]) => {
        const item = document.createElement('div');
        item.className = 'vver-spec-item';
        item.innerHTML = `
          <div class="vver-spec-label">${label}</div>
          <div class="vver-spec-val">${val}</div>
        `;
        this.cardSpecsEl.appendChild(item);
      });
      (info.nodes || []).forEach((nodeId) => {
        const nodeBtn = document.createElement('button');
        nodeBtn.type = 'button';
        nodeBtn.className = 'vver-spec-item vver-node-btn';
        nodeBtn.textContent = EQUIPMENT_NODE_LABELS[nodeId];
        nodeBtn.addEventListener('click', () => this.showNode(nodeId));
        this.cardSpecsEl.appendChild(nodeBtn);
      });
      if (info.actionLabel && info.actionMode) {
        const actBtn = document.createElement('button');
        actBtn.type = 'button';
        actBtn.className = 'vver-card-action-btn';
        actBtn.textContent = info.actionLabel;
        actBtn.addEventListener('click', () => {
          if (info.actionMode === 'core') {
            if (typeof window.activateViewMode === 'function') {
              window.activateViewMode('core', { updateHash: true, push: true });
            }
            if (typeof window.setCoreSubMode === 'function') {
              window.setCoreSubMode('core');
            } else {
              this.showCore();
            }
          } else if (typeof window.setCoreSubMode === 'function' && (info.actionMode === 'fuelrod' || info.actionMode === 'tvs')) {
            window.setCoreSubMode(info.actionMode);
          } else if (info.actionMode === 'fuelrod') {
            this.showFuelRod();
          } else if (info.actionMode === 'tvs') {
            this.showTvs();
          }
        });
        this.cardSpecsEl.appendChild(actBtn);
      }
    }

    this.pinElements.forEach((p) => {
      p.el.classList.toggle('active', p.id === componentId);
    });
    this.updateMobileCardUi();
  },

  selectComponent(componentId, focusCamera = true) {
    if (!VVER_SPECS[componentId]) return;
    this.state.selectedId = componentId;
    this.updateInfoCard(componentId);

    const info = VVER_SPECS[componentId];
    if (info && focusCamera) {
      const dy = this.explodeLiftFor(componentId, this.explodedProgress);
      const sc = this.portraitDistanceScale();
      this.state.camTargetLook.copy(info.labelPos);
      const rel = new THREE.Vector3().subVectors(info.camOffset, info.labelPos).multiplyScalar(sc);
      this.state.camTargetPos.copy(info.labelPos).add(rel);
      this.state.camTargetLook.y += dy;
      this.state.camTargetPos.y += dy;
      this.state.camAnimating = true;
    }
  },

  focusOnNode(nodeId) {
    this.selectComponent(nodeId, true);
  },

  setOverviewMode() {
    this.state.camTargetPos.set(17.0, 17.0, 24.0);
    this.state.camTargetLook.set(0, 9.7, 0);
    this.state.camAnimating = true;
    this.selectComponent('rpv', false);
    if (typeof sound !== 'undefined' && sound.click) sound.click(580);
  },

  toggleLabels(btn) {
    this.state.labelsVisible = !this.state.labelsVisible;
    if (btn) btn.classList.toggle('active', this.state.labelsVisible);
    this.updateLabelsVisibility();
    if (typeof sound !== 'undefined' && sound.click) sound.click(520);
  },

  toggleAutoRotate() {
    if (!this.controls) return;
    this.controls.autoRotate = !this.controls.autoRotate;
    const btnThree = document.getElementById('btnThreeAutoRotate');
    const btnCore = document.getElementById('btnCore3DAutoRotate');
    if (btnThree) btnThree.classList.toggle('active', this.controls.autoRotate);
    if (btnCore) {
      btnCore.classList.toggle('active', this.controls.autoRotate);
      btnCore.setAttribute('aria-pressed', this.controls.autoRotate ? 'true' : 'false');
    }
    if (typeof sound !== 'undefined' && sound.click) sound.click(580);
  },

  setPreset(preset) {
    if (!this.controls || !this.camera) return;
    const kind = this.state.viewKind || (this.state.equipmentMode ? 'overview' : 'reactor');
    if (kind === 'overview' && this.state.detailId) {
      this.frameNode();
      return;
    }
    const equipmentView = (kind === 'overview')
      ? EQUIPMENT_VIEWS[preset === 'overview' ? 'iso' : preset === 'bottom' ? 'ulr' : preset === 'core' ? 'vessel' : preset]
      : null;
    if (equipmentView) {
      this.state.camTargetPos.set(...equipmentView.pos);
      this.state.camTargetLook.set(...equipmentView.look);
    } else if (kind === 'core' && (preset === 'iso' || preset === 'overview')) {
      if (this.state.coreShowAllRcca) {
        this.state.camTargetPos.set(8.6, 8.8, 13.4);
        this.state.camTargetLook.set(-0.1, 4.15, 0.2);
      } else {
        this.state.camTargetPos.set(6.8, 7.6, 12.6);
        this.state.camTargetLook.set(-0.15, 3.65, 0.25);
      }
    } else if (kind === 'tvs' && (preset === 'iso' || preset === 'overview')) {
      this.state.camTargetPos.set(4.0, 3.2, 8.6);
      this.state.camTargetLook.set(0.05, 2.75, 0);
    } else if (kind === 'fuelrod' && (preset === 'iso' || preset === 'overview')) {
      this.state.camTargetPos.set(1.8, 4.3, 20.0);
      this.state.camTargetLook.set(1.8, 3.35, 0.0);
    } else if (preset === 'iso' || preset === 'overview') {
      this.state.camTargetPos.set(16.5, 18.0, 31.5);
      this.state.camTargetLook.set(0.2, 10.4, 0);
    } else if (preset === 'vessel' || preset === 'core') {
      this.state.camTargetPos.set(8.5, 10.5, 9.5);
      this.state.camTargetLook.set(0, 8.36, 0);
    } else if (preset === 'top') {
      this.state.camTargetPos.set(0.01, 26.0, 0.01);
      this.state.camTargetLook.set(0, 8.36, 0);
    } else if (preset === 'ulr' || preset === 'bottom') {
      this.state.camTargetPos.set(8.5, 3.2, 8.5);
      this.state.camTargetLook.set(0, 1.5, 0);
    } else if (VVER_SPECS[preset]) {
      this.focusOnNode(preset);
      return;
    }
    const sc = this.portraitDistanceScale();
    if (sc > 1.0) {
      const rel = new THREE.Vector3().subVectors(this.state.camTargetPos, this.state.camTargetLook).multiplyScalar(sc);
      this.state.camTargetPos.copy(this.state.camTargetLook).add(rel);
    }
    this.state.camAnimating = true;
    this.updateHudZoom();
  },

  setViewPreset(preset) {
    this.setPreset(preset);
  },

  zoomWheel(deltaY) {
    if (!this.controls) return;
    const factor = deltaY > 0 ? 1.09 : 0.91;
    this.controls.targetRadius = Math.max(this.controls.minDistance, Math.min(this.controls.maxDistance, this.controls.targetRadius * factor));
    this.updateHudZoom();
  },

  zoomStep(dir) {
    if (!this.controls) return;
    const factor = dir > 0 ? 1.15 : 0.86;
    this.controls.targetRadius = Math.max(this.controls.minDistance, Math.min(this.controls.maxDistance, this.controls.targetRadius * factor));
    this.updateHudZoom();
  },

  updateHudZoom() {
    const hud = document.getElementById('hudZoom');
    if (!hud || !this.camera || !this.controls) return;
    const dist = this.camera.position.distanceTo(this.controls.target);
    const pct = Math.round((28.0 / Math.max(1, dist)) * 100);
    hud.textContent = pct + '%';
  },

  resize() {
    if (!this.initialized || !this.renderer || !this.camera) return;
    const container = document.getElementById('threeContainer');
    if (!container) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w < 2 || h < 2) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.updateHudZoom();
  },

  // ==========================================================================
  // РЕАКТОР В-491: МЕРНАЯ РЕЙКА, ПОТОКИ, СТУПЕНЧАТЫЙ РАЗРЕЗ, ЧИСТЫЙ РЕНТГЕН
  // И ВЕРТИКАЛЬНАЯ ОСЕВАЯ РАЗБОРКА (ПОРЯДОК ППР)
  // ==========================================================================
  decorateRpvHeightRuler(parent) {
    if (!parent || parent.userData.rpvRulerDecorated) return;
    parent.userData.rpvRulerDecorated = true;
    const marks = [
      [0.0, '0 м', false, 220, 1.35, 0.34],
      [5.0, '5 м', false, 220, 1.35, 0.34],
      [11.185, '11,19 м · корпус', false, 440, 2.55, 0.36],
      [19.41, '19,41 м', true, 280, 1.65, 0.36],
    ];
    marks.forEach(([h, label, accent, cw, sw, sh]) => {
      const sp = this.makeScaleSprite(label, sw, sh, accent, cw);
      sp.position.set(-5.15 - (sw - 1.35) * 0.45, Math.max(0.28, h), 0.05);
      parent.add(sp);
    });
    const spHuman = this.makeScaleSprite('Рост 1,75 м', 2.05, 0.38, true, 360);
    spHuman.position.set(-5.30, 1.75, 0.05);
    parent.add(spHuman);

    // Подписи горизонтального блока ширины (в Three.js Y_bl = -3.38 / -3.15 → Z = +3.38 / +3.15)
    const spWidthShell = this.makeScaleSprite('Ø 4,645 м · корпус', 2.85, 0.38, true, 460);
    spWidthShell.position.set(0.0, 0.34, 3.82);
    parent.add(spWidthShell);

    const spWidthNoz = this.makeScaleSprite('5,260 м · по патрубкам', 3.15, 0.38, false, 500);
    spWidthNoz.position.set(3.95, 0.34, 3.15);
    parent.add(spWidthNoz);
  },

  buildReactorFlowGroup(parent) {
    if (this.rpvFlowGroup) return;
    const grp = new THREE.Group();
    grp.name = 'RPV_Flow_Paths';
    const pulses = [];

    const pol = (r, deg, y) => {
      const a = (deg * Math.PI) / 180;
      return new THREE.Vector3(r * Math.cos(a), y, -r * Math.sin(a));
    };

    const addTube = (points, colorHex, radius = 0.055, opacity = 0.88) => {
      const curve = new THREE.CatmullRomCurve3(points);
      const geo = new THREE.TubeGeometry(curve, 36, radius, 10, false);
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: opacity < 1,
        opacity,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 4;
      mesh.raycast = () => {};
      grp.add(mesh);
      return curve;
    };

    const addConeAt = (curve, t, colorHex, size = 0.17) => {
      const pt = curve.getPointAt(t);
      const dir = curve.getTangentAt(t).normalize();
      const geo = new THREE.ConeGeometry(size * 0.56, size * 1.45, 12);
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, depthWrite: false });
      const cone = new THREE.Mesh(geo, mat);
      cone.position.copy(pt);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      cone.renderOrder = 5;
      cone.raycast = () => {};
      grp.add(cone);
      return cone;
    };

    const addPulses = (curve, colorHex, count = 2, speed = 0.38, size = 0.15) => {
      for (let i = 0; i < count; i++) {
        const cone = addConeAt(curve, i / count, colorHex, size);
        pulses.push({ curve, mesh: cone, phase: i / count, speed });
      }
    };

    // 1. Холодный вход 298,6 °C (петля 2, -20.5°, Y=7.535) → опускной зазор → днище → вход в зону
    const coldCurve = addTube([
      pol(3.22, -20.5, 7.535),
      pol(2.22, -20.5, 7.535),
      pol(1.90, -25.0, 6.85),
      pol(1.90, -28.0, 4.40),
      pol(1.88, -32.0, 1.85),
      pol(1.42, -38.0, 0.85),
      pol(0.75, -52.0, 0.88),
      pol(0.55, -60.0, 2.15),
    ], 0x38bdf8, 0.062, 0.90);
    addPulses(coldCurve, 0x7dd3fc, 3, 0.34, 0.19);

    // 2. Подъём через активную зону (3 вертикальных потока с плавным нагревом #38bdf8 → #f59e0b → #ef4444)
    const coreSpecs = [
      { r: 0.62, deg: -40.0 },
      { r: 0.42, deg: -65.5 },
      { r: 0.62, deg: -88.0 }
    ];
    coreSpecs.forEach((cs) => {
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        pts.push(pol(cs.r, cs.deg, 2.15 + t * (6.72 - 2.15)));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 24, 0.052, 8, false);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cCold = new THREE.Color(0x38bdf8);
      const cMid = new THREE.Color(0xf59e0b);
      const cHot = new THREE.Color(0xef4444);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const frac = Math.max(0, Math.min(1, (pos.getY(i) - 2.15) / (6.72 - 2.15)));
        if (frac < 0.5) tmp.copy(cCold).lerp(cMid, frac * 2.0);
        else tmp.copy(cMid).lerp(cHot, (frac - 0.5) * 2.0);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false
      }));
      mesh.renderOrder = 4;
      mesh.raycast = () => {};
      grp.add(mesh);
      addPulses(curve, 0xfbbf24, 2, 0.48, 0.16);
    });

    // 3. Горячий выход 329,7 °C (из-под БЗТ → окно шахты → верхний патрубок Ду 850, -20.5°, Y=9.335)
    const hotCurve = addTube([
      pol(0.60, -52.0, 6.72),
      pol(1.15, -35.0, 8.20),
      pol(1.75, -24.0, 9.20),
      pol(2.20, -20.5, 9.335),
      pol(3.22, -20.5, 9.335),
    ], 0xef4444, 0.062, 0.92);
    addPulses(hotCurve, 0xfca5a5, 3, 0.40, 0.19);

    // Компактные высококонтрастные 3D-таблички температур снаружи разрезанных патрубков Ду 850
    const makeFlowBadge = (text, fill, stroke, fg) => {
      const cv = document.createElement('canvas');
      cv.width = 520; cv.height = 64;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(10, 8, 500, 48, 10);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = fg;
      ctx.font = '700 28px "JetBrains Mono", "Inter", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, 260, 33);
      const tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
      sp.scale.set(3.45, 0.44, 1);
      sp.renderOrder = 12;
      return sp;
    };
    const spIn = makeFlowBadge('Вход 298,6 °C · Ду 850', 'rgba(12, 74, 110, 0.90)', 'rgba(56, 189, 248, 0.95)', '#e0f2fe');
    spIn.position.copy(pol(5.05, -20.5, 6.75));
    grp.add(spIn);
    const spOut = makeFlowBadge('Выход 329,7 °C · Ду 850', 'rgba(153, 27, 27, 0.90)', 'rgba(248, 113, 113, 0.95)', '#fee2e2');
    spOut.position.copy(pol(5.05, -20.5, 9.95));
    grp.add(spOut);

    grp.visible = false;
    parent.add(grp);
    this.rpvFlowGroup = grp;
    this.rpvFlowPulses = pulses;
  },

  buildExplodeGuides(parent) {
    if (this.rpvAxisGuides) return;
    const grp = new THREE.Group();
    grp.name = 'RPV_Explode_Guides';
    const matMain = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, depthWrite: false });
    const matSub = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.26, depthWrite: false });
    const addLine = (x, z, y0, y1, mat) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x, y0, z),
        new THREE.Vector3(x, y1, z)
      ]);
      const ln = new THREE.Line(geo, mat);
      ln.raycast = () => {};
      grp.add(ln);
    };
    addLine(0, 0, 0, 45.8, matMain);
    [[2.15, 2.15], [-2.15, 2.15], [2.15, -2.15], [-2.15, -2.15]].forEach(([x, z]) => {
      addLine(x, z, 11.2, 38.0, matSub);
    });
    grp.visible = false;
    parent.add(grp);
    this.rpvAxisGuides = grp;
  },

  syncRpvCutawayVisibility() {
    const cutOn = Boolean(this.state.rpvCutaway) || this.explodedProgress > 0.05;
    (this.rpvWedgeParts || []).forEach((obj) => { obj.visible = !cutOn; });
    (this.rpvCutCapParts || []).forEach((obj) => { obj.visible = cutOn && !this.state.xray; });
  },

  syncRpvFlowVisibility() {
    if (!this.rpvFlowGroup) return;
    const show = Boolean(this.state.rpvFlow) && this.explodedProgress < 0.08;
    this.rpvFlowGroup.visible = show;
  },

  setRpvCutaway(enabled, adjustCam = true) {
    const on = Boolean(enabled);
    if (on && this.state.xray) {
      this.setXRay(false);
    }
    this.state.rpvCutaway = on;
    this.syncRpvCutawayVisibility();
    if (on && this.explodedTarget < 0.05) {
      this.state.rpvFlow = true;
      this.syncRpvFlowVisibility();
      if (adjustCam && this.state.viewKind === 'reactor') {
        this.state.camTargetPos.set(14.5, 16.5, 31.0);
        this.state.camTargetLook.set(1.2, 10.6, 0);
        this.state.camAnimating = true;
      }
    } else if (!on && !this.state.xray) {
      this.state.rpvFlow = false;
      this.syncRpvFlowVisibility();
    }
    this.updateToolbarButtons();
    return on;
  },

  toggleRpvCutaway() {
    const res = this.setRpvCutaway(!this.state.rpvCutaway, true);
    if (typeof sound !== 'undefined' && sound.click) sound.click(540);
    return res;
  },

  setRpvFlow(enabled) {
    const on = Boolean(enabled);
    if (on && !this.state.rpvCutaway && !this.state.xray && this.explodedTarget < 0.05) {
      this.setRpvCutaway(true, true);
      return true;
    }
    this.state.rpvFlow = on;
    this.syncRpvFlowVisibility();
    this.updateToolbarButtons();
    return on;
  },

  toggleRpvFlow() {
    const res = this.setRpvFlow(!this.state.rpvFlow);
    if (typeof sound !== 'undefined' && sound.click) sound.click(560);
    return res;
  },

  toggleRpvScaleRef() {
    this.state.rpvScaleRefVisible = !this.state.rpvScaleRefVisible;
    if (this.rpvScaleRef) this.rpvScaleRef.visible = this.state.rpvScaleRefVisible;
    this.updateToolbarButtons();
    if (typeof sound !== 'undefined' && sound.click) sound.click(540);
  },

  setXRay(enabled) {
    const on = Boolean(enabled);
    if (on && this.state.rpvCutaway) {
      this.state.rpvCutaway = false;
    }
    this.state.xray = on;
    const m = window.vverModel || {};
    const layerRules = [
      { obj: m.vessel, color: 0x7ea8cc, opacity: 0.16, roughness: 0.15, metalness: 0.10, edges: true, edgeAngle: 42, edgeOp: 0.18 },
      { obj: m.upper || this.upperBlock, color: 0x9ab8d4, opacity: 0.10, roughness: 0.18, metalness: 0.12, edges: false },
      { obj: m.barrel, color: 0xcbd5e1, opacity: 0.22, roughness: 0.24, metalness: 0.30, edges: false },
      { obj: m.shroud, color: 0xd8dee6, opacity: 0.32, roughness: 0.26, metalness: 0.35, edges: false }
    ];

    layerRules.forEach((rule) => {
      if (!rule.obj) return;
      rule.obj.traverse((child) => {
        if (!child.isMesh || child.userData.isXrayEdges || child.userData.isCutCap) return;
        if (!child.userData.solidMaterial) {
          child.userData.solidMaterial = child.material;
          const xm = new THREE.MeshStandardMaterial({
            color: rule.color,
            transparent: true,
            opacity: rule.opacity,
            roughness: rule.roughness,
            metalness: rule.metalness,
            depthWrite: false,
            side: THREE.FrontSide
          });
          xm.envMapIntensity = 0.65;
          child.userData.xrayMaterial = xm;
          if (rule.edges) {
            const edges = new THREE.LineSegments(
              new THREE.EdgesGeometry(child.geometry, rule.edgeAngle || 42),
              new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: rule.edgeOp || 0.18, depthWrite: false })
            );
            edges.userData.isXrayEdges = true;
            edges.raycast = () => {};
            edges.visible = false;
            child.add(edges);
            child.userData.xrayEdges = edges;
          }
        }
        child.material = this.state.xray ? child.userData.xrayMaterial : child.userData.solidMaterial;
        if (child.userData.xrayEdges) child.userData.xrayEdges.visible = this.state.xray;
        child.renderOrder = this.state.xray ? 2 : 0;
        child.castShadow = !this.state.xray;
      });
    });

    this.syncRpvCutawayVisibility();
    this.syncRpvFlowVisibility();
    this.updateToolbarButtons();
    return this.state.xray;
  },

  toggleXRay() {
    const res = this.setXRay(!this.state.xray);
    if (typeof sound !== 'undefined' && sound.click) sound.click(580);
    return res;
  },

  // --------------------------------------------------------------------------
  // ПООЧЕРЁДНАЯ ВЕРТИКАЛЬНАЯ РАЗБОРКА ПО ОСИ (ПОРЯДОК ППР, СНИЗУ ВВЕРХ, БЕЗ ПЕРЕСЕЧЕНИЙ):
  //   корпус (0) → шахта ВКУ (+2,6) → выгородка (+13,0) → 163 ТВС (+19,1)
  //   → БЗТ (+20,6) → верхний блок с ШЭМ-3 (+25,2) — зазоры 1,50–1,61 м
  // --------------------------------------------------------------------------
  EXPLODE_CUT_Y: 10.4,
  EXPLODE_Y: { vessel: 0.0, barrel: 2.6, shroud: 13.0, core: 19.1, bzt: 20.6, upper: 25.2 },
  EXPLODE_WINDOWS: {
    upper: [0.00, 0.48],
    bzt: [0.14, 0.64],
    core: [0.28, 0.78],
    shroud: [0.42, 0.90],
    barrel: [0.54, 1.00]
  },
  EXPLODE_LAYER_OF: {
    rpv: 'vessel', flange: 'vessel', nozzles: 'vessel', barrel: 'barrel',
    shroud: 'shroud', core: 'core', bzt: 'bzt', upper_block: 'upper'
  },

  layerWindowEase(layer, progress) {
    const k = Math.max(0, Math.min(1, progress || 0));
    const win = this.EXPLODE_WINDOWS[layer];
    if (!win) return k;
    const t = Math.max(0, Math.min(1, (k - win[0]) / Math.max(0.001, win[1] - win[0])));
    return t * t * (3 - 2 * t);
  },

  explodeLiftFor(componentId, progress) {
    const layer = this.EXPLODE_LAYER_OF[componentId];
    if (!layer) return 0;
    return (this.EXPLODE_Y[layer] || 0) * this.layerWindowEase(layer, progress);
  },

  prepareExplodeLayers() {
    const m = window.vverModel;
    if (!m || !m.vessel || this.upperBlock) return;
    if (m.upper) {
      this.upperBlock = m.upper;
      this.layerBaseY = {
        vessel: m.vessel.position.y,
        barrel: m.barrel ? m.barrel.position.y : 0,
        shroud: m.shroud ? m.shroud.position.y : 0,
        core: m.core ? m.core.position.y : 0,
        bzt: m.bzt ? m.bzt.position.y : 0,
        upper: m.upper.position.y
      };
      this.applyExploded(this.explodedProgress);
      return;
    }
    // Fallback для процедурной модели без отдельного RPV_Upper_Block
    this.layerBaseY = {
      vessel: m.vessel.position.y,
      barrel: m.barrel ? m.barrel.position.y : 0,
      shroud: m.shroud ? m.shroud.position.y : 0,
      core: m.core ? m.core.position.y : 0,
      bzt: m.bzt ? m.bzt.position.y : 0,
      upper: 0
    };
  },

  isObjectVisibleInTree(obj) {
    for (let o = obj; o; o = o.parent) {
      if (!o.visible) return false;
    }
    return true;
  },

  filterClipHits(hits) {
    return hits.filter((h) => {
      if (!this.isObjectVisibleInTree(h.object)) return false;
      const u = h.object.userData;
      if (this.state.xray && u.xrayMaterial && u.componentId === 'rpv') return false;
      if (this.state.xray && u.xrayMaterial && u.componentId === 'upper_block') return false;
      if (u.clipMaxY !== undefined && h.point.y > u.clipMaxY + 0.02) return false;
      if (u.clipMinY !== undefined && h.point.y < u.clipMinY - 0.02) return false;
      return true;
    });
  },

  setExploded(progress, immediate = false) {
    const val = Math.max(0.0, Math.min(1.0, typeof progress === 'number' ? progress : (progress ? 1.0 : 0.0)));
    const wasAssembled = this.explodedTarget < 0.01;
    this.explodedTarget = val;
    this.state.exploded = val > 0.01;

    if (val > 0.05) {
      this.state.rpvFlow = false;
    }
    if (immediate) {
      this.explodedProgress = val;
      this.applyExploded(val);
    }

    if (!immediate && this.state.viewKind === 'reactor') {
      if (wasAssembled && val >= 0.01) {
        if (window.innerWidth <= 768) {
          const sc = this.portraitDistanceScale();
          this.state.camTargetLook.set(0, 22.3, 0);
          this.state.camTargetPos.set(16.0, 25.0, 74.0 * sc);
        } else {
          // Сдвиг look вправо (+X), чтобы вертикальный стек ППР не закрывался карточкой справа
          this.state.camTargetLook.set(6.0, 22.3, 0);
          this.state.camTargetPos.set(25.0, 26.0, 71.0);
        }
        this.state.camAnimating = true;
      } else if (!wasAssembled && val < 0.01) {
        this.setPreset('iso');
      }
    }

    this.syncRpvCutawayVisibility();
    this.syncRpvFlowVisibility();
    this.updateToolbarButtons();
    return this.explodedTarget;
  },

  toggleExploded() {
    const next = this.explodedTarget > 0.5 ? 0.0 : 1.0;
    this.setExploded(next);
    if (typeof sound !== 'undefined' && sound.click) sound.click(540);
    return next;
  },

  applyExploded(progress) {
    if (!window.vverModel) return;
    const m = window.vverModel;
    const k = Math.max(0, Math.min(1, progress));
    const base = this.layerBaseY || {};
    const Y = this.EXPLODE_Y;
    const place = (obj, layer) => {
      if (obj) obj.position.y = (base[layer] || 0) + (Y[layer] || 0) * this.layerWindowEase(layer, k);
    };
    place(m.vessel, 'vessel');
    place(m.barrel, 'barrel');
    place(m.shroud, 'shroud');
    place(m.core, 'core');
    place(m.bzt, 'bzt');
    place(this.upperBlock, 'upper');

    if (this.rpvAxisGuides) this.rpvAxisGuides.visible = k > 0.05;
    this.syncRpvCutawayVisibility();
    this.syncRpvFlowVisibility();

    (this.pinElements || []).forEach((pin) => {
      if (pin.mode !== 'reactor') return;
      const spec = VVER_SPECS[pin.id];
      if (!spec || !spec.labelPos) return;
      pin.baseWorldPos.copy(spec.labelPos);
      pin.baseWorldPos.y += this.explodeLiftFor(pin.id, k);
    });
  },

  // ==========================================================================
  // СИНХРОНИЗАЦИЯ С ФИЗИЧЕСКИМ ДВИЖКОМ И АНИМАЦИОННЫЙ ЦИКЛ (60 FPS)
  // ==========================================================================
  render(dtReal = 0.016) {
    if (!this.initialized || this.contextLost) return;
    const dt = Math.min(dtReal, 0.05);

    // Строгая проверка паузы симуляции (учет паузы window.sim.isPaused)
    const isPaused = Boolean(window.sim && window.sim.isPaused) === true;
    const timeSpeed = (window.sim && typeof window.sim.timeSpeed === 'number')
      ? Math.max(0, window.sim.timeSpeed)
      : 1.0;
    const simDt = isPaused ? 0.0 : dt * timeSpeed;

    this.elapsed += simDt;

    // Плавная интерполяция поочерёдной вертикальной разборки ППР
    if (Math.abs(this.explodedProgress - this.explodedTarget) > 0.0005) {
      const dir = this.explodedTarget > this.explodedProgress ? 1 : -1;
      const step = dt * 0.85;
      if (Math.abs(this.explodedTarget - this.explodedProgress) <= step) {
        this.explodedProgress = this.explodedTarget;
      } else {
        this.explodedProgress += dir * step;
      }
      this.applyExploded(this.explodedProgress);
    } else if (this.explodedProgress !== this.explodedTarget) {
      this.explodedProgress = this.explodedTarget;
      this.applyExploded(this.explodedProgress);
    }

    // Живая анимация 3D-потоков теплоносителя в разрезе/рентгене (не зависит от sim.isPaused)
    if (this.rpvFlowGroup && this.rpvFlowGroup.visible && this.rpvFlowPulses && this.rpvFlowPulses.length) {
      const upVec = this._flowUpVec || (this._flowUpVec = new THREE.Vector3(0, 1, 0));
      const nowSec = performance.now() * 0.001;
      this.rpvFlowPulses.forEach((p) => {
        const t = (nowSec * p.speed + p.phase) % 1.0;
        p.mesh.position.copy(p.curve.getPointAt(t));
        p.mesh.quaternion.setFromUnitVectors(upVec, p.curve.getTangentAt(t).normalize());
      });
    }

    // Анимация и живая синхронизация режимов активной зоны
    const kind = this.state.viewKind || 'reactor';
    if (kind === 'core' && this.coreGroup) {
      this.updateCoreLive(false);
    } else if (kind === 'tvs' && this.tvsRccaCluster) {
      let targetPct = this.state.tvsRodPct;
      if (this.state.tvsRodSyncSim && window.sim) {
        targetPct = window.sim.az1Tripped ? 0.0 : (typeof window.sim.group10Pos === 'number' ? window.sim.group10Pos : 72.4);
        if (Math.abs(targetPct - this.state.tvsRodPct) > 0.2) {
          this.state.tvsRodPct = targetPct;
          const rng = document.getElementById('tvsRodRange');
          const valEl = document.getElementById('tvsRodVal');
          if (rng) rng.value = String(Math.round(targetPct));
          if (valEl) valEl.textContent = `${Math.round((targetPct / 100) * 373)} см`;
        }
      }
      const targetLift = (Math.max(0, Math.min(100, targetPct)) / 100.0) * 3.73;
      this.tvsRccaCurrentLift += (targetLift - this.tvsRccaCurrentLift) * Math.min(1.0, dt * 8.0);
      this.tvsRccaCluster.position.y = this.tvsRccaCurrentLift;
      const rccaPin = (this.pinElements || []).find((p) => p.id === 'tvs_rcca');
      if (rccaPin) rccaPin.baseWorldPos.y = 4.62 + this.tvsRccaCurrentLift;
    } else if (kind === 'fuelrod' && this.fuelRodModel) {
      if (Math.abs(this.rodExplodeProgress - this.rodExplodeTarget) > 0.0005) {
        this.rodExplodeProgress += (this.rodExplodeTarget - this.rodExplodeProgress) * Math.min(1.0, dt * 6.5);
        this.applyRodExploded(this.rodExplodeProgress);
      } else if (this.rodExplodeProgress !== this.rodExplodeTarget) {
        this.rodExplodeProgress = this.rodExplodeTarget;
        this.applyRodExploded(this.rodExplodeProgress);
      }
    }

    // Плавная интерполяция перемещения камеры
    if (this.state.camAnimating) {
      this.camera.position.lerp(this.state.camTargetPos, Math.min(1, dt * 5.2));
      this.controls.target.lerp(this.state.camTargetLook, Math.min(1, dt * 5.8));
      // Иначе VVEROrbitControls.update() возвращает камеру на прежнюю орбиту
      if (this.controls.syncFromCamera) this.controls.syncFromCamera();
      if (
        this.camera.position.distanceTo(this.state.camTargetPos) < 0.08 &&
        this.controls.target.distanceTo(this.state.camTargetLook) < 0.05
      ) {
        this.state.camAnimating = false;
        if (this.controls.syncFromCamera) this.controls.syncFromCamera();
      }
    }

    if (this.controls && this.controls.update) {
      this.controls.update(isPaused || this.state.camAnimating ? 0.0 : dt);
    }

    this.renderer.render(this.scene, this.camera);

    // Проекция 3D-выносок в экранные координаты DOM
    if (this.state.labelsVisible && this.labelsLayer) {
      const container = document.getElementById('threeContainer');
      const w = container ? container.clientWidth : 1000;
      const h = container ? container.clientHeight : 650;

      const insideVisible = this.state.rpvCutaway || this.explodedProgress > 0.35 || this.state.xray;
      const visiblePins = [];
      this.pinElements.forEach((pin) => {
        if (pin.mode !== kind) {
          pin.el.style.opacity = '0';
          pin.el.style.pointerEvents = 'none';
          return;
        }
        this.projectedVec.copy(pin.baseWorldPos);
        this.projectedVec.project(this.camera);

        const spec = VVER_SPECS[pin.id];
        if ((kind === 'reactor' && spec && spec.internal && !insideVisible) || this.projectedVec.z > 1.0 || this.projectedVec.z < -1.0) {
          pin.el.style.opacity = '0';
          pin.el.style.pointerEvents = 'none';
        } else {
          let x = (this.projectedVec.x * 0.5 + 0.5) * w;
          let y = (-this.projectedVec.y * 0.5 + 0.5) * h;
          if (w <= 640) {
            x = Math.max(82, Math.min(w - 82, x));
            y = Math.max(88, Math.min(h - 58, y));
          } else if (h <= 380) {
            x = Math.max(120, Math.min(w - 120, x));
            y = Math.max(92, Math.min(h - 46, y));
          }
          visiblePins.push({ el: pin.el, x, y });
        }
      });

      // Лёгкая 2D-разводка перекрывающихся плашек по вертикали
      if (visiblePins.length > 1) {
        visiblePins.sort((a, b) => a.y - b.y);
        for (let i = 0; i < visiblePins.length; i++) {
          const a = visiblePins[i];
          for (let j = i + 1; j < visiblePins.length; j++) {
            const b = visiblePins[j];
            if (Math.abs(a.x - b.x) < 175 && b.y - a.y < 30) {
              b.y = Math.min(h - 48, a.y + 30);
            }
          }
        }
      }
      visiblePins.forEach((p) => {
        p.el.style.left = `${p.x}px`;
        p.el.style.top = `${p.y}px`;
        p.el.style.opacity = '1';
        p.el.style.pointerEvents = 'auto';
      });
    }
  },

  update(dtReal = 0.016) {
    this.render(dtReal);
  },

  updateAndRender(dtReal = 0.016) {
    this.render(dtReal);
  },

  destroy() {
    if (!this.initialized) return;
    if (this.canvas) {
      if (this._boundPointerDown) this.canvas.removeEventListener('pointerdown', this._boundPointerDown);
      if (this._boundPointerMove) this.canvas.removeEventListener('pointermove', this._boundPointerMove);
      if (this._boundPointerUp) this.canvas.removeEventListener('pointerup', this._boundPointerUp);
    }
    if (this.controls && typeof this.controls.dispose === 'function') {
      this.controls.dispose();
    }
    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose && m.dispose());
          else if (obj.material.dispose) obj.material.dispose();
        }
      });
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
    const container = document.getElementById('threeContainer');
    if (container) container.innerHTML = '';

    this.interactableMeshes = [];
    this.interactiveMeshes = [];
    this.pinElements = [];
    window.vverModel = null;
    this.vverModel = null;
    this.envGroup = null;
    this.coreGroup = null;
    this.coreBundleInst = null;
    this.coreHardwareInst = null;
    this.coreRccaSpidersInst = null;
    this.coreRccaRodsInst = null;
    this.coreSupportBase = null;
    this.coreScaleRef = null;
    this.coreBztEnvelope = null;
    this.coreSelectionRing = null;
    this.coreRccaMap = [];
    this.tvsModel = null;
    this.tvsFrontRods = null;
    this.tvsRccaCluster = null;
    this.tvsScaleRef = null;
    this.fuelRodModel = null;
    this.rodPelletsSlide = null;
    this.rodSpringMesh = null;
    this.rodScaleRef = null;
    this.rodExplodeProgress = 0.0;
    this.rodExplodeTarget = 0.0;
    this.equipmentModel = null;
    this.equipmentMeshes = [];
    this.equipmentMaterials = {};
    this.detailMeshes = [];
    this.equipmentEnvironment = null;
    this.rpvModel = null;
    this.rpvWedgeParts = [];
    this.rpvCutCapParts = [];
    this.rpvScaleRef = null;
    this.rpvFlowGroup = null;
    this.rpvFlowPulses = [];
    this.rpvAxisGuides = null;
    this.layerBaseY = null;
    this.upperBlock = null;
    this.state.rpvCutaway = false;
    this.state.rpvFlow = false;
    this.state.rpvScaleRefVisible = true;
    this.state.viewKind = 'reactor';
    this.state.equipmentMode = false;
    this.state.detailId = null;
    this.explodedProgress = 0.0;
    this.explodedTarget = 0.0;
    this.initialized = false;
  },

  // Поддержка лучевого хит-тестинга («Простыми словами» / checkRaycaster)
  checkRaycaster(mx, my, rect) {
    if (!this.raycaster || !this.camera) return;
    this.raycaster.setFromCamera(this.mouseNDC, this.camera);
    const hits = this.filterClipHits(this.raycaster.intersectObjects(this.state.equipmentMode ? this.raycastMeshes() : this.interactiveMeshes, true));
    if (hits.length > 0 && hits[0].object.userData.tooltipInfo) {
      const info = hits[0].object.userData.tooltipInfo;
      this.hoveredMesh = hits[0].object;
      if (typeof populateTooltipDOM === 'function') {
        populateTooltipDOM(info, mx, my, rect);
      }
    } else {
      this.hoveredMesh = null;
      const tooltipEl = document.getElementById('canvasTooltip');
      if (tooltipEl) {
        tooltipEl.style.display = 'none';
      }
    }
  }
};

window.addEventListener('resize', () => {
  if (typeof sim !== 'undefined' && sim.viewMode === '3d') {
    threeCtrl.resize();
  } else if (threeCtrl.initialized) {
    threeCtrl.resize();
  }
});

// Глобальные привязки в window
window.VVEROrbitControls = VVEROrbitControls;
window.VVER_SPECS = VVER_SPECS;
window.threeCtrl = threeCtrl;
window.checkRaycaster = (mx, my, rect) => threeCtrl.checkRaycaster(mx, my, rect);