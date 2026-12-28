/**
 * ReactorLab — Автотесты физики, законов сохранения, регрессии замечаний 1–6
 * и методического прогона аналога OECD/NEA V1000CT-1 (упражнение 1).
 * Запуск: node tests/verify_physics.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function loadSimulationContext() {
  const logs = [];
  const context = {
    console,
    Math,
    Number,
    Array,
    Object,
    Boolean,
    String,
    isFinite,
    performance: { now: () => 0 },
    addLog: (msg, type = 'info') => logs.push({ msg, type }),
    window: null,
    document: undefined,
    coreAssemblies: []
  };
  context.window = context;
  vm.createContext(context);

  const theorySrc = fs.readFileSync(path.join(rootDir, 'theory_data.js'), 'utf8');
  const physicsSrc = fs.readFileSync(path.join(rootDir, 'physics_engine.js'), 'utf8');
  vm.runInContext(theorySrc, context, { filename: 'theory_data.js' });
  vm.runInContext(physicsSrc, context, { filename: 'physics_engine.js' });
  return { ctx: context, logs, theorySrc };
}

function advanceSim(ctx, seconds, dtFrame = 0.05) {
  ctx.sim.timeScale = 1;
  ctx.sim.timeSpeed = 1;
  const steps = Math.round(seconds / dtFrame);
  for (let i = 0; i < steps; i++) {
    ctx.stepPhysics(dtFrame);
  }
}

const results = [];
function runTest(id, name, fn) {
  try {
    const detail = fn();
    results.push({ id, name, ok: true, detail });
    console.log(`[PASS] ${id}. ${name} — ${detail}`);
  } catch (err) {
    results.push({ id, name, ok: false, detail: err.message });
    console.error(`[FAIL] ${id}. ${name} — ${err.message}`);
  }
}

// 1. Номинал, IAPWS-IF97 и теплобаланс 1К/2К
runTest('T1', 'Номинал, IAPWS-IF97 и устойчивость 60 с', () => {
  const { ctx } = loadSimulationContext();
  ctx.resetPhysicsToNominal(ctx.sim);
  const tSat2 = ctx.calcSaturationTempC(7.0);
  const tSat1 = ctx.calcSaturationTempC(16.2);
  assert.ok(Math.abs(tSat2 - 285.83) < 0.1, `T_нас(7,0 МПа) = ${tSat2}`);
  assert.ok(Math.abs(tSat1 - 348.36) < 0.1, `T_нас(16,2 МПа) = ${tSat1}`);
  const q1 = ctx.sim.thermalPowerMW;
  advanceSim(ctx, 60);
  const q2 = ctx.sim.sgHeatMW;
  const err1 = Math.abs(ctx.sim.thermalPowerMW - q1) / q1 * 100;
  const err2 = Math.abs(q2 - 3200.0) / 3200.0 * 100;
  assert.ok(err1 < 1.0, `Дрейф Nт за 60 с: ${err1.toFixed(2)}%`);
  assert.ok(err2 < 1.0, `Небаланс Q_ПГ: ${err2.toFixed(2)}%`);
  assert.ok(!ctx.sim.az1Tripped, 'Ложная АЗ-1 на номинале');
  return `Tнас 7,0=${tSat2.toFixed(2)} °C; 16,2=${tSat1.toFixed(2)} °C; Qпг=${q2.toFixed(1)} МВт; P1=${ctx.sim.primaryPressureMPa.toFixed(2)} МПа`;
});

// 2. Остаточное тепловыделение vs Вэй-Вигнер (10 с .. 72 ч)
runTest('T2', 'Остаточное тепловыделение vs Вэй–Вигнер (10 с … 72 ч)', () => {
  const { ctx } = loadSimulationContext();
  const d = ctx.NUCLEAR_CONSTANTS.DECAY_HEAT;
  const tOp = 365 * 86400;
  const times = [10, 60, 600, 3600, 28800, 86400, 259200];
  let maxErrPct = 0;
  for (const t of times) {
    const expMW = d.FRACTIONS.reduce((acc, f, i) => acc + f * d.NOMINAL_MW * Math.exp(-d.LAMBDAS[i] * t), 0);
    const wwMW = 3200 * 0.066 * (Math.pow(t, -0.2) - Math.pow(t + tOp, -0.2));
    const err = Math.abs(expMW - wwMW) / wwMW * 100;
    if (err > maxErrPct) maxErrPct = err;
  }
  assert.ok(maxErrPct <= 8.0, `Макс. отклонение от Вэя–Вигнера ${maxErrPct.toFixed(2)}% > 8%`);
  return `макс. откл. ${maxErrPct.toFixed(2)}% (норма ≤ 8%)`;
});

// 3. Баг №1: Глубина йодной ямы (от номинала −1570 pcm vs полное −4420 pcm)
runTest('T3', 'Замечание 1: Йодная яма (от номинала vs полное отравление)', () => {
  const { ctx, theorySrc } = loadSimulationContext();
  const x = ctx.NUCLEAR_CONSTANTS.XENON_CONSTANTS;
  const wI = x.YIELD_IODINE / (x.YIELD_IODINE + x.YIELD_XENON);
  let iRel = 1.0;
  let xeRel = 1.0;
  let maxXe = 1.0;
  let maxT = 0;
  const dt = 10;
  for (let t = dt; t <= 24 * 3600; t += dt) {
    const dI = -x.LAMBDA_IODINE * iRel;
    const dXe = x.LAMBDA_XENON * ((1 + x.BURNUP_RATIO) * wI * iRel - xeRel);
    iRel += dI * dt;
    xeRel += dXe * dt;
    if (xeRel > maxXe) {
      maxXe = xeRel;
      maxT = t;
    }
  }
  const rhoRel = -(xeRel * 0 + (maxXe - 1.0)) * x.NOMINAL_POISONING_PCM;
  const rhoFull = -maxXe * x.NOMINAL_POISONING_PCM;
  assert.ok(Math.abs(rhoRel - (-1570)) < 40, `rhoRel = ${rhoRel}`);
  assert.ok(Math.abs(rhoFull - (-4420)) < 60, `rhoFull = ${rhoFull}`);
  assert.ok(!theorySrc.includes('провал $\\approx -4400\\ \\text{pcm}$ относительно номинала'), 'В theory_data.js осталась старая формулировка −4400 pcm относительно номинала');
  assert.ok(theorySrc.includes('1570') && theorySrc.includes('4420'), 'В theory_data.js должны быть указаны обе величины −1570 и −4420 pcm');
  return `пик x=${maxXe.toFixed(3)} на ${(maxT / 3600).toFixed(2)} ч; от ном. ${rhoRel.toFixed(0)} pcm; полн. ${rhoFull.toFixed(0)} pcm`;
});

// 4. Баг №2: АЗ-1 + 8 ч + 30 с симуляции (КД, P1, отсутствие ложной САОЗ)
runTest('T4', 'Замечание 2: АЗ-1 + 8 ч + 30 с (уровень КД, P1, нет ложной САОЗ)', () => {
  const { ctx } = loadSimulationContext();
  ctx.resetPhysicsToNominal(ctx.sim);
  ctx.triggerAZ1('Тест АЗ-1');
  advanceSim(ctx, 5);
  ctx.applyTimeSkip('8h');
  const kd0 = ctx.sim.pressurizerLevelM;
  const p0 = ctx.sim.primaryPressureMPa;
  advanceSim(ctx, 30);
  assert.ok(ctx.sim.pressurizerLevelM >= 4.8 && ctx.sim.pressurizerLevelM <= 6.5, `H_КД = ${ctx.sim.pressurizerLevelM}`);
  assert.ok(ctx.sim.primaryPressureMPa > 14.0, `P1 = ${ctx.sim.primaryPressureMPa}`);
  assert.equal(ctx.sim.primarySaturated, false, 'Ложный переход в насыщение');
  assert.equal(ctx.sim.eccsSignal, false, 'Ложный сигнал САОЗ');
  assert.equal(ctx.sim.saozActive, false, 'Ложная работа САОЗ');
  return `H_КД ${kd0.toFixed(2)}→${ctx.sim.pressurizerLevelM.toFixed(2)} м; P1 ${p0.toFixed(2)}→${ctx.sim.primaryPressureMPa.toFixed(2)} МПа; САОЗ=откл`;
});

// 5. Баг №3 и сохранение массы + бора при течи Ду 200
runTest('T5', 'Замечание 3: Сохранение массы и бора при течи Ду 200', () => {
  const { ctx } = loadSimulationContext();
  ctx.resetPhysicsToNominal(ctx.sim);
  const L = ctx.NUCLEAR_CONSTANTS.LOCA;

  // 1) Аналитическая проверка скорости роста бора при подаче только САОЗ ВД (4×150 м³/ч) в массу 100 т
  ctx.startLoca(L.BREAK_D_SCENARIO_M);
  ctx.sim.primarySaturated = true;
  ctx.sim.primaryMixMassKg = 100000;
  ctx.sim.primaryMassKg = 100000;
  ctx.sim.primaryMassT = 100;
  ctx.sim.boronConc = 9.6;
  ctx.sim.primaryBoronMassG = 960000;
  ctx.sim._boronSynced = 9.6;
  ctx.sim.primaryMixEnergyKJ = 100000 * 1100;
  ctx.sim.primaryMixH = 1200;
  ctx.sim.primaryPressureMPa = 6.2;
  ctx.sim.geWaterM3 = 0;
  ctx.sim.eccsManualStart = true;
  ctx.sim.eccsSignal = true;
  ctx.sim.primaryLeakActive = false;
  ctx.sim.breakDiameterM = 0;
  ctx.stepPhysics(0.02);
  const bStart = ctx.sim.boronConc;
  const mStart = ctx.sim.primaryMassKg;
  const gStart = ctx.sim.primaryBoronMassG;
  let mIn = 0;
  for (let k = 0; k < 1000; k++) { // 20 с
    const dt = 0.02;
    ctx.stepPhysics(dt);
    mIn += ((ctx.sim.hpFlowKgS || 0) + (ctx.sim.lpFlowKgS || 0)) * dt;
  }
  const deltaC100 = ctx.sim.boronConc - bStart;
  assert.ok(deltaC100 > 0.05 && deltaC100 < 0.6, `Прирост бора за 20 с САОЗ ВД (100 т) = ${deltaC100.toFixed(3)} г/кг`);
  assert.ok(Math.abs(deltaC100 - (16 - bStart) * mIn / (mStart + mIn)) < 0.05, 'Несовпадение с аналитическим смешением');
  assert.ok(Math.abs((ctx.sim.primaryBoronMassG - gStart) - mIn * L.ECCS_BORON_G_KG) < 1.0, 'Невязка бора (100 т)');

  // 2) Реальный сценарий течи Ду 200 (прогрев 30 с → интегральный контроль 30..50 с с dt=0.005 с)
  const { ctx: real } = loadSimulationContext();
  real.resetPhysicsToNominal(real.sim);
  real.startLoca(L.BREAK_D_SCENARIO_M);
  advanceSim(real, 30);
  assert.equal(real.sim.primarySaturated, true, 'К 30 с течи Ду 200 контур должен быть в насыщении');
  const m0 = real.sim.primaryMixMassKg;
  const b0 = real.sim.primaryBoronMassG;
  const c0Init = real.sim.boronConc;
  const u0 = real.sim.primaryMixEnergyKJ;
  const hEccs = 4.18 * L.ECCS_WATER_T_C + 0.0011 * L.ECCS_WATER_T_C * L.ECCS_WATER_T_C;
  const hGe = 4.18 * L.GE_WATER_T_C + 0.0011 * L.GE_WATER_T_C * L.GE_WATER_T_C;
  let rhsM = 0;
  let rhsB = 0;
  let rhsU = 0;
  for (let i = 0; i < 4000; i++) { // 20 с при dt = 0.005 с
    const dt = 0.005;
    const hMix0 = real.sim.primaryMixH;
    const cPrev = real.sim.boronConc;
    real.stepPhysics(dt);
    const pumped = (real.sim.hpFlowKgS || 0) + (real.sim.lpFlowKgS || 0);
    const ge = real.sim.geFlowKgS || 0;
    const brk = real.sim.breakFlowKgS || 0;
    rhsM += (pumped + ge - brk) * dt;
    rhsB += ((pumped + ge) * L.ECCS_BORON_G_KG - brk * cPrev) * dt;
    rhsU += ((real.sim.thermalPowerMW - (real.sim.sgHeatMW || 0)) * 1000 + pumped * hEccs + ge * hGe - brk * hMix0) * dt;
  }
  const errM = Math.abs((real.sim.primaryMixMassKg - m0) - rhsM);
  const errB = Math.abs((real.sim.primaryBoronMassG - b0) - rhsB);
  const errU = Math.abs((real.sim.primaryMixEnergyKJ - u0) - rhsU);
  const deltaCReal = real.sim.boronConc - c0Init;
  assert.ok(deltaCReal > 0.0 && deltaCReal < 1.0, `Прирост бора в течи Ду 200 (30→50 с) = ${deltaCReal.toFixed(3)} г/кг`);
  assert.ok(errM < 1.0, `Невязка массы = ${errM.toFixed(4)} кг`);
  assert.ok(errB < 1.0, `Невязка бора = ${errB.toFixed(4)} г`);
  globalThis.__locaEnergyCheck = { errU, dU: real.sim.primaryMixEnergyKJ - u0 };
  return `ΔC(100 т)=+${deltaC100.toFixed(3)}, ΔC(Ду200)=+${deltaCReal.toFixed(3)} г/кг; errM=${errM.toFixed(3)} кг, errB=${errB.toFixed(3)} г`;
});

// 6. Сохранение энергии в насыщенном контуре (реальная течь Ду 200, t=30→50 с)
runTest('T6', 'Сохранение энергии в насыщенном контуре (Ду 200, 30→50 с)', () => {
  const { errU, dU } = globalThis.__locaEnergyCheck || { errU: NaN, dU: NaN };
  assert.ok(Number.isFinite(errU) && errU < 500, `Невязка энергии = ${errU.toFixed(1)} кДж (> 500 кДж)`);
  const relPct = Math.abs(errU / dU) * 100;
  return `errU=${errU.toFixed(1)} кДж (${relPct.toFixed(4)}% от |ΔU|=${(Math.abs(dU) / 1e6).toFixed(2)} ГДж)`;
});

// 7. Баг №4: Частота сети vs обороты ротора турбины после АЗ-1
runTest('T7', 'Замечание 4: Частота сети ОРУ и выбег ротора после АЗ-1 (20 с)', () => {
  const { ctx } = loadSimulationContext();
  ctx.resetPhysicsToNominal(ctx.sim);
  ctx.triggerAZ1('Тест выбега турбины');
  advanceSim(ctx, 20);
  assert.equal(ctx.sim.gridFreqHz, 50.0, `gridFreqHz = ${ctx.sim.gridFreqHz}`);
  assert.equal(ctx.sim.generatorConnected, false, 'Выключатель ТГ должен быть отключён');
  assert.ok(ctx.sim.turbineRpm > 2850, `Слишком быстрое торможение ротора: ${ctx.sim.turbineRpm} об/мин`);
  return `сеть=${ctx.sim.gridFreqHz.toFixed(2)} Гц; выкл.ТГ=откл; n=${ctx.sim.turbineRpm.toFixed(0)} об/мин (через 20 с)`;
});

// 8. Баг №5: Остаточная мощность после +8 ч + 10 с симуляции
runTest('T8', 'Замечание 5: Полка остаточного тепловыделения после +8 ч (+10 с)', () => {
  const { ctx } = loadSimulationContext();
  ctx.resetPhysicsToNominal(ctx.sim);
  ctx.triggerAZ1('Тест полки Nост');
  advanceSim(ctx, 5);
  ctx.applyTimeSkip('8h');
  const q0 = ctx.sim.decayHeatMW;
  advanceSim(ctx, 10);
  const q10 = ctx.sim.decayHeatMW;
  const drop = Math.abs(q10 - q0);
  assert.ok(drop < 0.05, `Обвал Nост за 10 с: ${q0.toFixed(3)} → ${q10.toFixed(3)} МВт`);
  return `Nост: ${q0.toFixed(3)} → ${q10.toFixed(3)} МВт (Δ=${drop.toFixed(4)} МВт)`;
});

// 9. Баг №6: Время установления мгновенных нейтронов и сглаживание в theory_data.js
runTest('T9', 'Замечание 6: Формулировка Λ/β и сглаживания 110 мс в теории', () => {
  const { ctx, theorySrc } = loadSimulationContext();
  const tauPromptMs = (ctx.NUCLEAR_CONSTANTS.LAMBDA_PROMPT / ctx.NUCLEAR_CONSTANTS.BETA_EFF) * 1000;
  const tauSmoothMs = (1 / 9.0) * 1000;
  assert.ok(!theorySrc.includes('за доли миллисекунды'), 'В theory_data.js осталась фраза «за доли миллисекунды»');
  assert.ok(theorySrc.includes('5{,}4') || theorySrc.includes('5,4'), 'В theory_data.js отсутствует 5,4 мс');
  assert.ok(theorySrc.includes('110'), 'В theory_data.js отсутствует 110 мс');
  return `Λ/β=${tauPromptMs.toFixed(2)} мс; сглаж.=${tauSmoothMs.toFixed(0)} мс`;
});

// 10. Зависимость α_m(C_B, T) и критичность сценариев 2 и 3
runTest('T10', 'Зависимость α_m(C_B, T) и старт сценариев 2/3', () => {
  const { ctx } = loadSimulationContext();
  const r62 = ctx.calcModeratorReactivityPcm(195, 6.20, 140);
  const r16 = ctx.calcModeratorReactivityPcm(195, 16.0, 140);
  const rNom = ctx.calcModeratorReactivityPcm(314.15, 6.20, 18.7);
  assert.ok(Math.abs(rNom) < 1e-6, `На номинале ρ_mod = ${rNom}`);
  assert.ok(r62 > 1500 && r62 < 3000, `ρ_mod(195 °C, 6,2 г/кг) = ${r62} (ожидалось < 3000 pcm, не +4070)`);
  assert.ok(r16 > 500 && r16 < 1800, `ρ_mod(195 °C, 16 г/кг) = ${r16} (ожидалось < 1800 pcm)`);

  // Проверка сценария 2 (startup)
  const sc2Other = (48.0 - 72.4) * ctx.NUCLEAR_CONSTANTS.FEEDBACKS.ROD_WORTH_G10
    - (315.0 - 680.0) * Math.abs(ctx.NUCLEAR_CONSTANTS.FEEDBACKS.ALPHA_DOPPLER)
    - (0.08 - 1.0) * ctx.NUCLEAR_CONSTANTS.FEEDBACKS.XENON_WORTH_FACTOR;
  const cb2 = ctx.solveCriticalBoron(6.20, 287.0, 50, sc2Other);
  const rho2 = sc2Other + ctx.calcModeratorReactivityPcm(287.0, cb2, 50) - (cb2 - 6.20) * 1400;
  assert.ok(Math.abs(rho2) < 25, `Сценарий 2 |ρ|=${rho2}`);

  // Проверка сценария 3 (xenon)
  const sc3Other = (86.0 - 72.4) * ctx.NUCLEAR_CONSTANTS.FEEDBACKS.ROD_WORTH_G10
    - (435.0 - 680.0) * Math.abs(ctx.NUCLEAR_CONSTANTS.FEEDBACKS.ALPHA_DOPPLER)
    - (1.48 - 1.0) * ctx.NUCLEAR_CONSTANTS.FEEDBACKS.XENON_WORTH_FACTOR;
  const cb3 = ctx.solveCriticalBoron(6.20, 296.25, 50, sc3Other);
  const rho3 = sc3Other + ctx.calcModeratorReactivityPcm(296.25, cb3, 50) - (cb3 - 6.20) * 1400;
  assert.ok(Math.abs(rho3) < 25, `Сценарий 3 |ρ|=${rho3}`);

  return `195 °C: +${r62.toFixed(0)} pcm (6,2 г/кг) / +${r16.toFixed(0)} pcm (16 г/кг); C_B сц.2=${cb2.toFixed(2)} (ρ=${rho2.toFixed(1)}), сц.3=${cb3.toFixed(2)} (ρ=${rho3.toFixed(1)})`;
});

// 11. Регуляторные требования НП-082-07 (п. 2.3.2.5, 2.3.2.7, 2.3.3.14, 2.3.3.15, 4.7)
runTest('T11', 'НП-082-07: блокировки +ρ, шаговость и возврат после АЗ-1', () => {
  const { ctx } = loadSimulationContext();
  ctx.resetPhysicsToNominal(ctx.sim);
  // 1) Шаговый подъём с паузой
  ctx.sim.armEnabled = false;
  const pos0 = ctx.sim.group10Pos;
  const stepOk1 = ctx.requestRodStepUp(ctx.sim);
  assert.equal(stepOk1, true, 'Первый шаг вверх должен быть разрешён');
  advanceSim(ctx, 1.5);
  assert.ok(Math.abs(ctx.sim.group10Pos - (pos0 + ctx.NUCLEAR_CONSTANTS.ROD_STEP_PCT)) < 1e-3, `Положение после шага: ${ctx.sim.group10Pos}`);
  assert.ok(ctx.sim.rodStepCooldownS > 0, 'Должна быть активна межшаговая пауза');
  const stepOk2 = ctx.requestRodStepUp(ctx.sim);
  assert.equal(stepOk2, false, 'Повторный шаг во время паузы должен блокироваться');

  // 2) АЗ-1 и пошаговое восстановление
  ctx.triggerAZ1('Тест НП-082-07');
  advanceSim(ctx, 5);
  assert.equal(ctx.unlatchAz1(ctx.sim), false, 'Нельзя снять АЗ-1 без проверки причины и СБ');
  assert.equal(ctx.confirmAz1CauseCleared(ctx.sim), true, 'Подтверждение причины при нормальных параметрах');
  assert.equal(ctx.runAz1SafetyDiagnostic(ctx.sim), true, 'Диагностика СБ');
  assert.equal(ctx.unlatchAz1(ctx.sim), true, 'Снятие защёлки АЗ-1');
  assert.equal(ctx.sim.az1Tripped, false, 'АЗ-1 должна быть снята');
  assert.ok(ctx.sim.groups1to9Pos < 5, 'Группы АЗ остаются внизу после снятия защёлки');

  // 3) Запрет ввода +ρ при не взведённых группах АЗ
  assert.equal(ctx.requestRodStepUp(ctx.sim), false, 'Шаг вверх запрещён при не взведённых АЗ');
  ctx.sim.boronMode = -1;
  ctx.sim.armEnabled = true;
  advanceSim(ctx, 0.2);
  assert.equal(ctx.sim.boronMode, 0, 'Ввод дистиллята должен блокироваться');
  assert.equal(ctx.sim.armEnabled, false, 'АРМ должен блокироваться');
  return 'шаг +0,54 % и пауза 2,5 с соблюдены; возврат 1→2→3 и блокировка +ρ работают';
});

// 12. Методический прогон аналога OECD/NEA V1000CT-1 (упражнение 1, точечная кинетика)
runTest('T12', 'Методический прогон аналога V1000CT-1 (пуск 4-го ГЦНА на ~27,5 %)', () => {
  const { ctx } = loadSimulationContext();
  ctx.resetPhysicsToNominal(ctx.sim);
  // Стартовое состояние аналогично V1000CT-1: 3 работающих петли, 4-я холодная, ~27,5 % Nном (880 МВт для В-491)
  ctx.sim.thermalPowerMW = 880.0;
  ctx.sim.neutronFlux = 0.275;
  ctx.sim.precursors = 0.275;
  ctx.sim.delayedPrecursors = ctx.NUCLEAR_CONSTANTS.DELAYED_GROUPS.map(() => 0.275);
  ctx.sim.precursorsSynced = 0.275;
  ctx.sim.decayHeatMW = 215.0 * 0.275;
  ctx.sim.decayGroups = ctx.NUCLEAR_CONSTANTS.DECAY_HEAT.FRACTIONS.map(f => f * ctx.sim.decayHeatMW);
  ctx.sim.decaySynced = ctx.sim.decayHeatMW;
  ctx.sim.iodine135 = 0.275;
  ctx.sim.xenon135 = ((1 + 2.57) * 0.275) / (1 + 2.57 * 0.275);
  ctx.sim.armEnabled = false;
  ctx.sim.group10Pos = 50.0;
  ctx.sim.groups1to9Pos = 100.0;
  ctx.sim.turbineValvePct = 27.5;
  ctx.sim.feedwaterFlowPct = 50.0;
  ctx.sim.coreInletTempC = 282.0;
  ctx.sim.coreOutletTempC = 293.4;
  ctx.sim.fuelTempC = 287.7 + 0.275 * 366.45;
  ctx.sim.steamHeaderPressMPa = 6.30;
  ctx.sim.steamTempC = ctx.calcSaturationTempC(6.30);
  ctx.sim.primaryPressureMPa = 15.8;
  ctx.sim.pressurizerLevelM = ctx.calcTargetKdLevelM(287.7);
  ctx.sim.loops[0] = { id: 1, pumpOn: true, rpm: 1000, flowPct: 100, tHot: 293.4, tCold: 282.0, sgLevelM: 2.70, sgPressMPa: 6.30 };
  ctx.sim.loops[1] = { id: 2, pumpOn: true, rpm: 1000, flowPct: 100, tHot: 293.4, tCold: 282.0, sgLevelM: 2.70, sgPressMPa: 6.30 };
  ctx.sim.loops[2] = { id: 3, pumpOn: false, rpm: 0, flowPct: 7.0, tHot: 279.0, tCold: 275.0, sgLevelM: 2.70, sgPressMPa: 6.30 };
  ctx.sim.loops[3] = { id: 4, pumpOn: true, rpm: 1000, flowPct: 100, tHot: 293.4, tCold: 282.0, sgLevelM: 2.70, sgPressMPa: 6.30 };

  const otherRho = (ctx.sim.group10Pos - 72.4) * ctx.NUCLEAR_CONSTANTS.FEEDBACKS.ROD_WORTH_G10
    - (ctx.sim.fuelTempC - 680.0) * Math.abs(ctx.NUCLEAR_CONSTANTS.FEEDBACKS.ALPHA_DOPPLER)
    - (ctx.sim.xenon135 - 1.0) * ctx.NUCLEAR_CONSTANTS.FEEDBACKS.XENON_WORTH_FACTOR;
  ctx.sim.boronConc = ctx.solveCriticalBoron(6.20, 287.7, 50, otherRho);
  ctx.syncPrimaryMassAndBoron(ctx.sim);

  const pStart = ctx.sim.thermalPowerMW;
  // Включение стоящего ГЦНА-3 (аналог MCP #3 на блоке №6 АЭС «Козлодуй»)
  ctx.sim.loops[2].pumpOn = true;
  let pMax = pStart;
  for (let i = 0; i < 600; i++) { // 30 с
    ctx.stepPhysics(0.05);
    if (ctx.sim.thermalPowerMW > pMax) pMax = ctx.sim.thermalPowerMW;
  }
  const pEnd = ctx.sim.thermalPowerMW;
  assert.ok(!ctx.sim.az1Tripped, 'Ложная АЗ-1 при пуске 4-го ГЦНА');
  assert.ok(ctx.sim.loops[2].flowPct > 95, `Петля 3 не вышла на номинал: ${ctx.sim.loops[2].flowPct.toFixed(1)}%`);
  assert.ok(pMax > pStart, `Мощность должна возрасти при притоке более холодной воды: ${pStart} → ${pMax}`);
  assert.ok(Number.isFinite(pEnd) && pEnd < 1600, `Неустойчивость мощности: ${pEnd}`);
  return `Nт: ${pStart.toFixed(0)} → пик ${pMax.toFixed(0)} → 30 с: ${pEnd.toFixed(0)} МВт; расход п.3=${ctx.sim.loops[2].flowPct.toFixed(1)} %; АЗ-1=нет`;
});

// 13. Регрессия 3 блокеров Волны 1 (обесточивание +8ч, галочки АЗ-1, уровень КД при АЗ-1)
runTest('T13', 'Регрессия 3 блокеров Волны 1 (обест.+8ч, галочки, КД)', () => {
  // 1) Обесточивание + 10 с + +8 ч + 10 с
  const { ctx: b } = loadSimulationContext();
  b.resetPhysicsToNominal(b.sim);
  b.startBlackout();
  advanceSim(b, 10);
  b.applyTimeSkip('8h');
  advanceSim(b, 10);
  assert.equal(b.sim.primarySaturated, false, 'Обесточивание +8ч: не должно быть насыщения');
  assert.ok(b.sim.primaryPressureMPa > 11.0, `Обесточивание +8ч: P1 = ${b.sim.primaryPressureMPa}`);
  assert.ok(b.sim.pressurizerLevelM > 1.5, `Обесточивание +8ч: H_КД = ${b.sim.pressurizerLevelM}`);
  assert.ok(b.sim.subcoolingMarginC > 40.0, `Обесточивание +8ч: ΔTsub = ${b.sim.subcoolingMarginC}`);

  // 2) Галочки шагов 1–2 сохраняются после unlatchAz1 и сбрасываются при взведении АЗ до 100 %
  const { ctx: r } = loadSimulationContext();
  r.resetPhysicsToNominal(r.sim);
  r.triggerAZ1('Тест галочек');
  advanceSim(r, 5);
  assert.equal(r.confirmAz1CauseCleared(r.sim), true);
  assert.equal(r.runAz1SafetyDiagnostic(r.sim), true);
  assert.equal(r.unlatchAz1(r.sim), true);
  assert.equal(r.sim.az1CauseCleared, true, 'Шаг 1 должен оставаться отмеченным до взведения АЗ');
  assert.equal(r.sim.az1SafetyChecked, true, 'Шаг 2 должен оставаться отмеченным до взведения АЗ');
  r.sim.withdrawing1to9 = true;
  advanceSim(r, 200, 0.05); // полный подъём групп АЗ №1–11 (0.54 %/с -> ~185 с)
  assert.equal(r.sim.groups1to9Pos, 100, 'Группы АЗ должны выйти на 100 %');
  assert.equal(r.sim.az1CauseCleared, false, 'Флаг шага 1 должен сброситься после взведения АЗ');
  assert.equal(r.sim.az1SafetyChecked, false, 'Флаг шага 2 должен сброситься после взведения АЗ');

  // 3) Штатный АЗ-1 + 60 с: уровень КД не проваливается ниже порога предупреждения 4,6 м
  const { ctx: k } = loadSimulationContext();
  k.resetPhysicsToNominal(k.sim);
  k.triggerAZ1('Тест уровня КД');
  let minKd = k.sim.pressurizerLevelM;
  for (let i = 0; i < 1200; i++) { // 60 с
    k.stepPhysics(0.05);
    if (k.sim.pressurizerLevelM < minKd) minKd = k.sim.pressurizerLevelM;
  }
  assert.ok(minKd >= 4.6, `Мин. уровень КД при штатном АЗ-1 = ${minKd.toFixed(2)} м (< 4,6 м)`);
  return `обест.+8ч: P1=${b.sim.primaryPressureMPa.toFixed(2)} МПа, H_КД=${b.sim.pressurizerLevelM.toFixed(2)} м; мин.H_КД(АЗ-1)=${minKd.toFixed(2)} м; галочки ОК`;
});

// 14. Регрессия аудита надёжности (10 проверок)
runTest('T14', 'Регрессия аудита (пауза, LOCA-скип, ЕЦ, стояночный бор, сухой контур)', () => {
  // 1) Обесточивание на паузе сразу вызывает АЗ-1 и открывает СПОТ ПГ без stepPhysics
  const { ctx: blk } = loadSimulationContext();
  blk.resetPhysicsToNominal(blk.sim);
  blk.startBlackout();
  assert.equal(blk.sim.az1Tripped, true, 'startBlackout должен сразу взводить АЗ-1');
  assert.equal(blk.sim.spotActive, true, 'startBlackout должен сразу открывать СПОТ ПГ');

  // 2) Таймскип при активной LOCA заблокирован
  const { ctx: lc } = loadSimulationContext();
  lc.resetPhysicsToNominal(lc.sim);
  lc.startLoca(lc.NUCLEAR_CONSTANTS.LOCA.BREAK_D_SCENARIO_M);
  const tBefore = lc.sim.time;
  const dBefore = lc.sim.operationalDays;
  lc.applyTimeSkip('12m');
  assert.equal(lc.sim.time, tBefore, 'Таймскип в LOCA не должен менять sim.time');
  assert.equal(lc.sim.operationalDays, dBefore, 'Таймскип в LOCA не должен менять operationalDays');

  // 3) Эффективные сутки кампании: 0 на АЗ-1 и ~15 при 50 % мощности за 1 мес
  const { ctx: op } = loadSimulationContext();
  op.resetPhysicsToNominal(op.sim);
  op.triggerAZ1('Тест эфф. суток');
  op.applyTimeSkip('1m');
  assert.equal(op.sim.operationalDays, 0, 'На АЗ-1 operationalDays не должны расти');
  op.resetPhysicsToNominal(op.sim);
  op.sim.thermalPowerMW = 1600.0;
  op.applyTimeSkip('1m');
  assert.ok(Math.abs(op.sim.operationalDays - 15.0) < 0.1, `При 50 % за 30 сут ожидалось 15 эфф. сут, получено ${op.sim.operationalDays}`);

  // 4) Распад Nост < 1,5 МВт и I/Xe -> ~0 через 12 мес после АЗ-1
  const { ctx: dk } = loadSimulationContext();
  dk.resetPhysicsToNominal(dk.sim);
  dk.triggerAZ1('Тест распада 12 мес');
  dk.applyTimeSkip('12m');
  assert.ok(dk.sim.decayHeatMW >= 0.05 && dk.sim.decayHeatMW < 1.5, `Nост(12 мес) = ${dk.sim.decayHeatMW} МВт`);
  assert.ok(dk.sim.iodine135 < 0.01, `I-135(12 мес) = ${dk.sim.iodine135}`);
  assert.ok(dk.sim.xenon135 < 0.01, `Xe-135(12 мес) = ${dk.sim.xenon135}`);

  // 5) Конец кампании + АЗ-1 + 1 мес: стояночный бор 16 г/кг и глубокая подкритичность
  const { ctx: eoc } = loadSimulationContext();
  eoc.resetPhysicsToNominal(eoc.sim);
  eoc.sim.criticalBoronConc = 0.50;
  eoc.sim.boronConc = 0.50;
  eoc.syncPrimaryMassAndBoron(eoc.sim);
  eoc.triggerAZ1('Тест стояночного бора КАК');
  eoc.applyTimeSkip('1m');
  assert.ok(eoc.sim.boronConc >= 16.0, `Стояночный бор = ${eoc.sim.boronConc} г/кг`);
  assert.ok(eoc.sim.rhoTotal < -1000.0, `Подкритичность = ${eoc.sim.rhoTotal} pcm`);

  // 6) Впрыск КД не работает при всех остановленных ГЦНА
  const { ctx: spOn } = loadSimulationContext();
  const { ctx: spOff } = loadSimulationContext();
  for (const c of [spOn, spOff]) {
    c.resetPhysicsToNominal(c.sim);
    c.sim.primaryPressureMPa = 17.0;
    c.sim.loops.forEach(lp => { lp.pumpOn = false; lp.rpm = 0; });
  }
  spOn.sim.sprayActive = true;
  spOff.sim.sprayActive = false;
  spOn.stepPhysics(0.02);
  spOff.stepPhysics(0.02);
  assert.ok(Math.abs(spOn.sim.primaryPressureMPa - spOff.sim.primaryPressureMPa) < 1e-9, 'Впрыск КД не должен снижать P1 без ГЦНА');

  // 7) ЕЦ при ΔT = 0 °C < 1,0 %
  const { ctx: nc } = loadSimulationContext();
  nc.resetPhysicsToNominal(nc.sim);
  nc.sim.loops.forEach(lp => { lp.pumpOn = false; lp.rpm = 0; lp.tHot = 290; lp.tCold = 290; });
  nc.sim.coreInletTempC = 290;
  nc.sim.coreOutletTempC = 290;
  nc.sim.thermalPowerMW = 0;
  nc.sim.decayHeatMW = 0;
  nc.stepPhysics(0.02);
  assert.ok(nc.sim.loops[0].flowPct < 1.0, `ЕЦ при ΔT = 0: ${nc.sim.loops[0].flowPct.toFixed(2)} %`);

  // 8) Блокировка разбавления при группе №12 <= 20 % даже при отключённом АРМ
  const { ctx: dil } = loadSimulationContext();
  dil.resetPhysicsToNominal(dil.sim);
  dil.sim.armEnabled = false;
  dil.sim.group10Pos = 18.0;
  dil.sim.boronMode = -1;
  dil.stepPhysics(0.02);
  assert.equal(dil.sim.boronMode, 0, 'Разбавление должно блокироваться при гр. №12 ≤ 20 % без АРМ');

  // 9) Зажим массы 20 т при сухой зоне обнуляет breakFlowKgS и не греет ГО
  const { ctx: dry } = loadSimulationContext();
  dry.resetPhysicsToNominal(dry.sim);
  dry.startLoca(dry.NUCLEAR_CONSTANTS.LOCA.BREAK_D_SCENARIO_M);
  dry.sim.primarySaturated = true;
  dry.sim.primaryMixMassKg = 20000;
  dry.sim.primaryMassKg = 20000;
  dry.sim.primaryMixEnergyKJ = 20000 * 1100;
  dry.sim.primaryMixH = 1200;
  dry.sim.primaryPressureMPa = 2.0;
  dry.sim.geWaterM3 = 0;
  dry.sim.eccsSignal = true;
  dry.sim.eccsManualStart = false;
  dry.sim.acPower = false;
  dry.sim.spotActive = false;
  const ct0 = dry.sim.containmentTempC;
  dry.stepPhysics(0.02);
  assert.equal(dry.sim.breakFlowKgS, 0, `На зажиме 20 т breakFlowKgS должен быть 0, получено ${dry.sim.breakFlowKgS}`);
  assert.ok(dry.sim.containmentTempC <= ct0 + 1e-6, `ГО не должна греться при нулевом расходе: ${ct0} → ${dry.sim.containmentTempC}`);

  // 10) Насыщенный ПГ на полу 0,80 МПа не греет 1-й контур
  const { ctx: sg } = loadSimulationContext();
  sg.resetPhysicsToNominal(sg.sim);
  sg.sim.primarySaturated = true;
  sg.sim.coreOutletTempC = 150.0;
  sg.sim.coreInletTempC = 150.0;
  sg.sim.steamHeaderPressMPa = 0.80;
  sg.sim.steamTempC = sg.calcSaturationTempC(0.80);
  sg.sim.primaryMixMassKg = 220000;
  sg.sim.primaryMassKg = 220000;
  sg.sim.primaryMixEnergyKJ = 220000 * 630;
  sg.sim.primaryPressureMPa = sg.calcSaturationPressureMPa(150.0);
  sg.stepPhysics(0.02);
  assert.equal(sg.sim.sgHeatMW, 0, `ПГ на полу 0,80 МПа не должен греть 1К: sgHeatMW = ${sg.sim.sgHeatMW}`);

  return `Nост(12м)=${dk.sim.decayHeatMW.toFixed(2)} МВт; бор=${eoc.sim.boronConc.toFixed(1)} г/кг; ЕЦ(ΔT=0)=${nc.sim.loops[0].flowPct.toFixed(1)} %; 10/10 OK`;
});

const failed = results.filter(r => !r.ok);
console.log(`\nИТОГ: ${results.length - failed.length}/${results.length} тестов пройдено.`);
if (failed.length > 0) {
  process.exit(1);
}
