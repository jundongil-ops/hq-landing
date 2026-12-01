/**
 * systems.js — 공종별 설비 (전기·소방·제어·외조기/HVAC·배관·시스템실링·DCC), 검사용 메인 배관 디테일,
 *              덕트(갈바·코팅·FM PVC), 기계실 압력용기, 유체 흐름(셰이더 튜브 + 인스턴스 파티클)
 * 반복 요소는 모두 Batch(InstancedMesh)로 묶어 드로우콜을 최소화합니다.
 * 좌표 구역(Z): [-14.6,-10.4] 외곽 / [-9.4,-5.6] 상부층 배관 밴드·하부층 통로 / [-4.4,-0.6] 공정 설비 /
 *              [0.6,4.4] 배관 밴드 A / [5.6,9.4] 배관 밴드 B / [10.4,14.6] 외곽
 */
import * as THREE from 'three';
import { BUILDING as B, QUALITY } from './config.js?v=20261201g';
import { Batch, GEO, pipeRun, addBands, makeBrushedSUS, makeSpangleMap } from './lib.js?v=20261201g';
import { dims } from './building.js?v=20261201g';

const C = B.colors;
const P = C.pipes;
const PAL = [P.orange, P.blue, P.green, P.yellow, P.red, P.purple, P.blue, P.green];
const RAD = [0.25, 0.17, 0.22, 0.14, 0.2, 0.16];
GEO.torus = new THREE.TorusGeometry(1, 0.14, 6, 18).rotateX(Math.PI / 2);
// 설비를 두지 않는 X 구간 (덕트 라이저·수직 상승 카메라 경로 확보)
const KEEP_OUT = [[-19.5, -10.5], [10.5, 26.5]];
const free = (x) => !KEEP_OUT.some(([a, b]) => x > a && x < b);

/* ───────────── 전기 (Electrical) ───────────── */
function ladderTray(rails, rungs, x0, x1, y, z, w, color, step = 0.4, alongZ = false) {
  const len = Math.abs(x1 - x0), mid = (x0 + x1) / 2;
  if (!alongZ) {
    rails.box(mid, y, z - w / 2, len, 0.12, 0.03, color);
    rails.box(mid, y, z + w / 2, len, 0.12, 0.03, color);
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += step) rungs.box(x, y - 0.05, z, 0.04, 0.025, w, color);
  } else {
    rails.box(z - w / 2, y, mid, 0.03, 0.12, len, color);
    rails.box(z + w / 2, y, mid, 0.03, 0.12, len, color);
    for (let zz = Math.min(x0, x1); zz <= Math.max(x0, x1); zz += step) rungs.box(z, y - 0.05, zz, w, 0.025, 0.04, color);
  }
}

function panelRow(boxes, leds, x0, n, y, z, face) {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * 0.9;
    boxes.box(x, y + 1.05, z, 0.86, 2.1, 0.6, C.panel);
    boxes.box(x, y + 1.1, z + face * 0.305, 0.74, 1.8, 0.02, C.panelFace);
    boxes.box(x, y + 2.18, z, 0.9, 0.08, 0.64, '#7C848D');
    leds.box(x - 0.22, y + 1.78, z + face * 0.318, 0.06, 0.06, 0.01, i % 5 === 0 ? '#FF3B30' : '#38E07B');
    leds.box(x - 0.1, y + 1.78, z + face * 0.318, 0.06, 0.06, 0.01, '#FFD54A');
  }
}

export function buildElectrical(layers) {
  const { levels, L } = dims();
  const x0 = -L / 2, x1 = L / 2;
  const mat = layers.material('electrical', { color: 0xffffff, emissive: 0x000000, roughness: 0.5, metalness: 0.35 });
  const lights = layers.material('electrical', { color: 0xffffff }, THREE.MeshBasicMaterial);
  const rails = new Batch(GEO.box, mat), rungs = new Batch(GEO.box, mat), boxes = new Batch(GEO.box, mat), leds = new Batch(GEO.box, lights);
  for (const Lv of levels.slice(1, 4)) {
    const y = Lv - 1.0;
    ladderTray(rails, rungs, x0 + 1, x1 - 3, y, -3.4, 0.6, C.tray);
    ladderTray(rails, rungs, x0 + 1, x1 - 3, y + 0.05, -4.1, 0.5, C.tray);
  }
  for (const x of [-14.5, -8.5, -24.5]) ladderTray(rails, rungs, -9.1, -3.7, levels[1] - 1.0, x, 0.45, C.tray, 0.4, true);
  boxes.box(x0 + 1.5, levels[3] / 2, -3.75, 0.6, levels[3], 0.12, C.tray);
  // 1층 수배전반 2열 (마주보는 배치) + 케이블 드롭
  panelRow(boxes, leds, x0 + 3.4, 27, 0, -8.9, 1);
  panelRow(boxes, leds, x0 + 3.4, 27, 0, -6.6, -1);
  for (let i = 0; i < 27; i += 2) for (const z of [-8.9, -6.6]) boxes.box(x0 + 3.4 + i * 0.9, 3.3, z, 0.2, 2.4, 0.12, C.tray);
  // 2층 MCC 라인업
  panelRow(boxes, leds, x0 + 5, 14, levels[1], -8.9, 1);
  // 변압기
  for (const z of [-8.3, -6.9]) {
    boxes.box(x0 + 1.7, 1.1, z, 1.5, 2.2, 1.1, '#A2A9B1');
    for (let k = -2; k <= 2; k++) boxes.box(x0 + 1.7 + k * 0.28, 1.0, z + 0.6, 0.04, 1.6, 0.12, '#8B929A');
  }
  layers.add('electrical', rails.build({ cast: true }));
  layers.add('electrical', rungs.build());
  layers.add('electrical', boxes.build({ cast: true }));
  layers.add('electrical', leds.build());
}

/* ───────────── 소방 (Fire Protection) ───────────── */
export function buildFire(layers) {
  const { xs, zs, levels, roof, L } = dims();
  const x0 = -L / 2, x1 = L / 2;
  const mat = layers.material('fire', { color: 0xffffff, emissive: 0x000000, roughness: 0.4, metalness: 0.35, envMapIntensity: 0.7 });
  const pipes = new Batch(GEO.cylLo, mat), heads = new Batch(GEO.cylLo, mat), boxes = new Batch(GEO.box, mat);
  const BODY = C.fire;
  const seg = (a, b, r) => pipes.seg(a, b, r, BODY);
  const W = zs[zs.length - 1] - zs[0];
  for (const Lv of levels.slice(1)) {
    const y = Lv - 0.75;
    for (const zm of [-7.5, 7.5]) seg([x0 + 0.6, y, zm], [x1 - 0.6, y, zm], 0.1);
    for (let i = 0; i < xs.length - 1; i++) {
      const x = (xs[i] + xs[i + 1]) / 2;
      seg([x, y, zs[0] + 0.6], [x, y, zs[zs.length - 1] - 0.6], 0.045);
      for (let z = zs[0] + 1.25; z < zs[0] + W; z += 2.5) {
        heads.trs([x, y - 0.12, z], null, [0.025, 0.18, 0.025], '#E8C25A');
        heads.trs([x, y - 0.21, z], null, [0.05, 0.015, 0.05], '#C9A23E');
      }
    }
  }
  const rx = x0 + 0.6, rz = zs[0] + 0.6;
  seg([rx, 0, rz], [rx, roof - 0.6, rz], 0.13);
  for (const Lv of levels.slice(1)) seg([rx, Lv - 0.75, rz], [rx, Lv - 0.75, -7.5], 0.1);
  for (const x of [-30, -15, 0, 15, 30]) for (const Lv of levels.slice(0, 5)) boxes.box(x + 1.0, Lv + 1.2, zs[0] + 0.38, 0.75, 0.95, 0.22, C.fire);
  const fz = 12.5;
  boxes.box(12, 0.12, fz, 3.2, 0.24, 1.6, '#6E757D');
  for (const dx of [-0.8, 0.8]) {
    pipes.member([12 + dx - 0.45, 0.65, fz], [12 + dx + 0.45, 0.65, fz], 0.32, 0.32, BODY);
    seg([12 + dx, 0.65, fz], [12 + dx, 1.8, fz], 0.1);
  }
  seg([11.2, 1.8, fz], [12.8, 1.8, fz], 0.12);
  seg([12, 1.8, fz], [12, levels[1] - 0.75, fz], 0.12);
  seg([12, levels[1] - 0.75, fz], [12, levels[1] - 0.75, 7.5], 0.12);
  boxes.box(14.2, 1.0, fz, 0.8, 1.8, 0.5, '#B71C1C');
  layers.add('fire', pipes.build({ cast: true }));
  layers.add('fire', heads.build());
  layers.add('fire', boxes.build({ cast: true }));
}

/* ───────────── 제어 (Control / Instrumentation) — 제어반·HMI·제어/통신 케이블 트레이·현장 계기 ───────────── */
function hmiTexture() {
  // HMI 화면 (공정 미믹 + 트렌드) — 캔버스 1장, 모든 화면 인스턴스가 공유
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160;
  const g = cv.getContext('2d');
  g.fillStyle = '#0B1A2A'; g.fillRect(0, 0, 256, 160);
  g.fillStyle = '#12304A'; g.fillRect(0, 0, 256, 18);
  g.fillStyle = '#7FDBFF'; g.font = 'bold 11px Arial'; g.fillText('HQ PLANT · CWS LOOP', 8, 13);
  g.strokeStyle = '#39C6FF'; g.lineWidth = 3;
  g.strokeRect(14, 34, 60, 46); g.beginPath(); g.moveTo(74, 57); g.lineTo(150, 57); g.lineTo(150, 100); g.lineTo(236, 100); g.stroke();
  g.fillStyle = '#38E07B'; g.beginPath(); g.arc(150, 57, 8, 0, 7); g.fill();
  g.strokeStyle = '#FFB23F'; g.lineWidth = 2; g.beginPath();
  for (let i = 0; i <= 40; i++) { const x = 14 + i * 5.5, y = 140 - 14 * Math.sin(i * 0.45) - i * 0.4; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  g.fillStyle = '#38E07B'; g.fillRect(200, 26, 44, 14); g.fillStyle = '#0B1A2A'; g.font = 'bold 10px Arial'; g.fillText('AUTO', 208, 37);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildControl(layers) {
  const { levels, roof, L, zs } = dims();
  const x0 = -L / 2, x1 = L / 2;
  const mat = layers.material('control', { color: 0xffffff, emissive: 0x000000, roughness: 0.5, metalness: 0.25 });
  const lights = layers.material('control', { color: 0xffffff }, THREE.MeshBasicMaterial);
  const boxes = new Batch(GEO.box, mat), cyl = new Batch(GEO.cylLo, mat), leds = new Batch(GEO.box, lights);
  const rails = boxes, rungs = boxes;
  for (const Lv of levels.slice(1, 6)) {
    ladderTray(rails, rungs, x0 + 1, x1 - 1, Lv - 1.0, 8.9, 0.4, C.telecom, 0.45);
    ladderTray(rails, rungs, x0 + 1, x1 - 1, Lv - 1.0, -12.2, 0.4, C.telecom, 0.45);
  }
  boxes.box(x1 - 12.4, levels[5] / 2, 8.9, 0.45, levels[5], 0.1, C.telecom);
  boxes.box(x0 + 3, levels[5] / 2, -12.2, 0.45, levels[5], 0.1, C.telecom);
  // 정션박스 (Z=5 열 기둥)
  for (const Lv of levels.slice(0, 6)) for (let x = -30; x <= 30; x += 10) {
    boxes.box(x, Lv + 1.6, 5.3, 0.5, 0.6, 0.22, '#CFD6DC');
    boxes.box(x, Lv + 1.6, 5.42, 0.42, 0.08, 0.02, C.telecom);
  }
  // 통신 랙 (2층, 외곽 열)
  const y0 = levels[1];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 7; i++) {
    const x = 7.4 + i * 0.7, z = -12.6 + row * 1.9, face = row ? -1 : 1;
    boxes.box(x, y0 + 1.0, z, 0.62, 2.0, 1.0, '#1E2328');
    for (let k = 0; k < 6; k++) leds.box(x - 0.18 + (k % 3) * 0.12, y0 + 0.6 + Math.floor(k / 3) * 0.6, z + face * 0.51, 0.05, 0.03, 0.01, k % 2 ? '#29B6F6' : '#38E07B');
  }
  // 계기 (Transmitter) — 배관 밴드 B 상부 + 신호선 → 통신 트레이
  for (let ti = 1; ti <= 5; ti++) {
    const y = levels[ti] + 2.0, trayY = levels[ti + 1] - 1.0;
    for (let x = x0 + 4; x <= x1 - 4; x += 6) {
      boxes.box(x, y + 0.42, 9.1, 0.16, 0.22, 0.16, C.instrument);
      cyl.trs([x, y + 0.66, 9.1], null, [0.07, 0.07, 0.07], '#E0E0E0');
      rails.member([x, y + 0.7, 9.1], [x, trayY, 9.1], 0.03, 0.03, C.telecom);
    }
  }
  // CCTV (외곽 기둥)
  for (const x of [-35, -20, -5, 10, 25]) for (const Lv of levels.slice(1, 7)) {
    boxes.box(x + 0.35, Lv - 0.9, zs[0] + 0.3, 0.26, 0.14, 0.14, '#ECEFF1');
    boxes.box(x + 0.35, Lv - 0.8, zs[0] + 0.22, 0.05, 0.12, 0.05, '#90A4AE');
  }
  // PLC/DDC 제어반 라인업 (2층, 통신 랙 옆) + HMI 화면 + 케이블 드롭
  const screenMat = layers.material('control', { color: 0xffffff, map: hmiTexture() }, THREE.MeshBasicMaterial);
  const screens = new Batch(GEO.box, screenMat);
  for (let i = 0; i < 7; i++) {
    const x = 0.9 + i * 0.86, z = -12.6;
    boxes.box(x, y0 + 1.1, z, 0.82, 2.2, 0.6, '#D3D9DF');
    boxes.box(x, y0 + 1.15, z + 0.305, 0.7, 1.9, 0.02, '#BCC4CC');
    boxes.box(x, y0 + 2.26, z, 0.86, 0.1, 0.64, C.control);
    boxes.box(x, y0 + 0.06, z, 0.86, 0.12, 0.64, C.control);
    if (i % 2 === 0) screens.box(x, y0 + 1.55, z + 0.318, 0.5, 0.31, 0.012, '#ffffff');
    for (let k = 0; k < 4; k++) leds.box(x - 0.24 + k * 0.08, y0 + 1.12, z + 0.32, 0.04, 0.04, 0.01, ['#38E07B', '#38E07B', '#FFD54A', '#29B6F6'][k]);
    boxes.box(x, (y0 + 2.3 + levels[2] - 1.0) / 2, z + 0.15, 0.16, levels[2] - 1.0 - y0 - 2.3, 0.08, C.telecom);
  }
  // 운전 데스크 (HMI 콘솔)
  boxes.box(3.5, y0 + 0.4, -10.4, 3.2, 0.8, 0.9, '#C9D0D7');
  for (const dx of [-1, 0, 1]) {
    boxes.box(3.5 + dx * 1.0, y0 + 1.15, -10.65, 0.86, 0.56, 0.05, '#1E2328');
    screens.box(3.5 + dx * 1.0, y0 + 1.15, -10.62, 0.78, 0.48, 0.012, '#ffffff');
  }
  layers.add('control', screens.build());
  // 옥상 통신 마스트
  const mz = zs[zs.length - 1] + 2.4;
  cyl.seg([-28.5, roof + 3.2, mz], [-28.5, roof + 10, mz], 0.08, '#CFD8DC');
  cyl.member([-28.5, roof + 8.2, mz - 0.3], [-28.5, roof + 8.2, mz - 0.5], 0.45, 0.45, '#ECEFF1');
  layers.add('control', boxes.build({ cast: true }));
  layers.add('control', cyl.build());
  layers.add('control', leds.build());
}

/* ───────────── 외조기 / HVAC ───────────── */
export function buildHVAC(layers) {
  const { xs, levels, roof, L } = dims();
  const x0 = -L / 2;
  const mat = layers.material('hvac', { color: 0xffffff, emissive: 0x000000, roughness: 0.4, metalness: 0.15 });
  const boxes = new Batch(GEO.box, mat), fans = new Batch(GEO.cyl, mat);
  for (const z of [-5, 5]) {
    for (let i = 0; i < xs.length - 1; i++) {
      const x = (xs[i] + xs[i + 1]) / 2;
      boxes.box(x, roof + 0.15, z, 4.4, 0.3, 3.2, '#9AA1A9');
      boxes.box(x, roof + 1.5, z, 4.2, 2.4, 3.0, C.mau);
      boxes.box(x, roof + 1.3, z + Math.sign(z) * 1.51, 3.4, 1.2, 0.04, '#B9C0C7');
      boxes.box(x - 2.11, roof + 1.5, z, 0.04, 2.0, 2.4, '#D5DADF');
      boxes.box(x, roof + 2.72, z, 4.0, 0.04, 2.8, '#E9ECEF');
      for (const dx of [-1.05, 1.05]) {
        fans.trs([x + dx, roof + 2.82, z], null, [0.72, 0.24, 0.72], C.fan);
        fans.trs([x + dx, roof + 2.95, z], null, [0.18, 0.06, 0.18], '#2B3036');
      }
    }
  }
  layers.add('hvac', boxes.build({ cast: true }));
  layers.add('hvac', fans.build());
}

/* ───────────── 배관 (Piping) — 다단 배관 랙 ───────────── */
export function buildPiping(layers) {
  const { xs, levels, roof, L } = dims();
  const x0 = -L / 2, x1 = L / 2;
  const mat = layers.material('piping', { color: 0xffffff, emissive: 0x000000, roughness: 0.5, metalness: 0.5, envMapIntensity: 0.95 });
  const pipes = new Batch(GEO.cyl, mat), joints = new Batch(GEO.sphere, mat), boxes = new Batch(GEO.box, mat);
  const wheels = new Batch(GEO.torus, mat), fl = new Batch(GEO.cyl, mat);
  const BODY = C.piping;
  const tiers = levels.length - 2; // 중간층 수
  const zA = [0.85, 1.5, 2.15, 2.8, 3.45, 4.1];
  const zB = [5.85, 6.5, 7.15, 7.8, 8.45, 9.1];
  const zC = [-9.1, -8.45, -7.8, -7.15, -6.5, -5.85];
  const hx0 = x0 + 1.2, hx1 = x1 - 1.2;
  const valve = (p, axis, r, color = '#C62828') => {
    // 플랜지형 게이트 밸브: 바디 + 플랜지 2 + 스템 + 핸들휠
    joints.trs(p, null, [r * 1.5, r * 1.5, r * 1.5], BODY);
    const d = r * 1.5;
    const a = axis === 'x' ? [1, 0, 0] : axis === 'z' ? [0, 0, 1] : [0, 1, 0];
    for (const s of [-1, 1]) fl.member([p[0] + a[0] * s * d, p[1] + a[1] * s * d, p[2] + a[2] * s * d], [p[0] + a[0] * s * (d + 0.05), p[1] + a[1] * s * (d + 0.05), p[2] + a[2] * s * (d + 0.05)], r * 1.65, r * 1.65, C.susBright);
    const up = axis === 'y' ? [0, 0, -1] : [0, 1, 0];
    const top = [p[0] + up[0] * (r * 1.5 + 0.35), p[1] + up[1] * (r * 1.5 + 0.35), p[2] + up[2] * (r * 1.5 + 0.35)];
    pipes.seg(p, top, 0.025, BODY);
    if (axis !== 'y') wheels.trs(top, null, [r * 1.4 + 0.08, r * 1.4 + 0.08, r * 1.4 + 0.08], color);
    else wheels.trs(top, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), [r + 0.12, r + 0.12, r + 0.12], color);
  };
  const header = (y, z, r, color, idx) => {
    pipes.seg([hx0, y, z], [hx1, y, z], r, BODY);
    for (let x = hx0 + 6 + (idx % 3) * 2; x < hx1 - 2; x += 10) {
      for (const s of [-1, 1]) fl.member([x + s * 0.04, y, z], [x + s * 0.12, y, z], r * 1.55, r * 1.55, C.susBright);
    }
    if (idx % 2 === 0) valve([hx0 + 4 + ((idx * 7.3) % (hx1 - hx0 - 8)), y, z], 'x', r, idx % 4 ? '#C62828' : '#FFC000');
  };
  const bandY = (ti) => levels[ti] + 2.0;
  for (let ti = 1; ti <= tiers; ti++) {
    const y = bandY(ti);
    const bands = [zA, zB];
    if (ti >= 3) bands.push(zC);
    bands.forEach((zs, bi) => {
      zs.forEach((z, k) => {
        const idx = ti * 7 + bi * 3 + k;
        header(y, z, RAD[(k + ti) % RAD.length] * (bi === 2 ? 0.85 : 1), PAL[(k + ti + bi * 2) % PAL.length], idx);
      });
      // 트래피즈 지지대 + 행거 (베이마다)
      const zc = (zs[0] + zs[zs.length - 1]) / 2, zw = Math.abs(zs[zs.length - 1] - zs[0]) + 0.8;
      const top = levels[ti + 1] - 0.62;
      for (let i = 0; i < xs.length - 1; i++) {
        const x = (xs[i] + xs[i + 1]) / 2;
        boxes.box(x, y - 0.34, zc, 0.16, 0.14, zw, C.support);
        for (const s of [-1, 1]) boxes.box(x, (y - 0.34 + top) / 2, zc + s * zw / 2, 0.06, top - y + 0.34, 0.06, C.support);
      }
    });
  }
  // 층간 입상관 (양 끝단, 90° 엘보)
  for (let ti = 1; ti < tiers; ti++) {
    const ya = bandY(ti), yb = bandY(ti + 1);
    const sets = ti % 2 ? [[zA, 0], [zB, 3], [zA, 4]] : [[zB, 1], [zA, 2], [zB, 5]];
    sets.forEach(([zs, k], j) => {
      const z = zs[k], r = Math.min(0.2, RAD[(k + ti) % RAD.length]), c = PAL[(k + ti + (zs === zB ? 2 : 0)) % PAL.length];
      const end = j % 2 ? -1 : 1;
      const xa = end > 0 ? hx1 : hx0, xr = end > 0 ? x1 - 0.55 : x0 + 0.55;
      pipeRun(pipes, joints, [[xa - end * 0.2, ya, z], [xr, ya, z], [xr, yb, z], [xa - end * 0.2, yb, z]], r, BODY);
    });
  }
  // 중간 입상관 (밴드 A ↔ B 사이, 다층 관통)
  for (const x of [-27.6, -2.6, 28.4]) {
    pipeRun(pipes, joints, [[x, bandY(1), zA[5]], [x, bandY(1) + 0.9, zA[5]], [x, bandY(1) + 0.9, 5.0 + 0.0], [x, bandY(4) + 0.9, 5.0], [x, bandY(4) + 0.9, zB[0]], [x, bandY(4), zB[0]]], 0.16, BODY);
    valve([x, bandY(2) + 1.0, 5.0], 'y', 0.16, '#FFC000');
  }
  // 공정 설비 (중간층 데크) + 분기관
  const eqX = [];
  for (let i = 0; i < xs.length - 1; i++) { const x = (xs[i] + xs[i + 1]) / 2; if (free(x)) eqX.push(x); }
  for (let ti = 1; ti <= tiers; ti++) {
    const Lv = levels[ti], y = bandY(ti);
    eqX.forEach((x, n) => {
      const type = (n + ti) % 3;
      if (type === 0) {        // 수평 열교환기
        pipes.member([x - 1.6, Lv + 0.95, -2.5], [x + 1.6, Lv + 0.95, -2.5], 0.5, 0.5, '#B8C2CC');
        joints.trs([x - 1.6, Lv + 0.95, -2.5], null, [0.3, 0.5, 0.5], '#B8C2CC');
        joints.trs([x + 1.6, Lv + 0.95, -2.5], null, [0.3, 0.5, 0.5], BODY);
        for (const s of [-1, 1]) boxes.box(x + s * 1.0, Lv + 0.25, -2.5, 0.2, 0.5, 0.9, C.support);
      } else if (type === 1) { // 수직 용기
        pipes.trs([x, Lv + 1.3, -2.5], null, [0.7, 2.1, 0.7], C.vessel);
        joints.trs([x, Lv + 2.35, -2.5], null, [0.7, 0.28, 0.7], C.vessel);
        for (const [dx, dz] of [[0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]]) boxes.box(x + dx, Lv + 0.15, -2.5 + dz, 0.08, 0.3, 0.08, C.support);
      } else {                 // 펌프 스키드 2기
        boxes.box(x, Lv + 0.1, -2.5, 2.6, 0.2, 1.2, '#6E757D');
        for (const s of [-1, 1]) {
          pipes.member([x + s * 0.7 - 0.35, Lv + 0.5, -2.5], [x + s * 0.7 + 0.35, Lv + 0.5, -2.5], 0.26, 0.26, C.pump);
          joints.sphere([x + s * 0.7 - 0.4, Lv + 0.5, -2.5], 0.2, BODY);
        }
      }
      // 분기관: 밴드 A 헤더 → 하향 → 공정 설비 (밸브 포함)
      const bx = x + 1.8, k = (n + ti) % 3, z0 = zA[k], r = 0.09 + 0.02 * k, c = PAL[(k + ti) % PAL.length];
      pipeRun(pipes, joints, [[bx, y, z0], [bx, Lv + 1.35, z0], [bx, Lv + 1.35, -1.9]], r, BODY);
      valve([bx, Lv + 1.35, -0.6], 'z', r, '#C62828');
    });
  }
  // 1층 펌프 스키드 + 하향 SUS 배관
  for (let i = 0; i < 6; i++) {
    const x = -31 + i * 4.2;
    boxes.box(x, 0.1, 7.5, 1.9, 0.2, 1.0, '#6E757D');
    pipes.member([x - 0.7, 0.55, 7.5], [x - 0.1, 0.55, 7.5], 0.33, 0.33, C.pump);
    pipes.member([x, 0.55, 7.5], [x + 0.85, 0.55, 7.5], 0.27, 0.27, BODY);
    joints.sphere([x - 0.05, 0.55, 7.5], 0.12, '#90A4AE');
    const z = zB[i % 6], r = 0.14, c = PAL[(i + 3) % PAL.length];
    pipeRun(pipes, joints, [[x - 0.4, 0.9, 7.5], [x - 0.4, 1.6, 7.5], [x - 0.4, 1.6, z], [x - 0.4, bandY(1), z]], r, BODY);
    valve([x - 0.4, 3.4, z], 'y', r, '#FFC000');
  }
  // 1층 SUS 저장 용기 4기 + 헤더
  for (const x of [1.2, 3.7, 6.3, 8.8]) {
    pipes.trs([x, 1.65, -7.5], null, [0.8, 2.3, 0.8], C.vessel);
    joints.trs([x, 2.8, -7.5], null, [0.8, 0.32, 0.8], C.vessel);
    joints.trs([x, 0.5, -7.5], null, [0.8, 0.32, 0.8], C.vessel);
    for (const [dx, dz] of [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) boxes.box(x + dx, 0.3, -7.5 + dz, 0.08, 0.6, 0.08, C.support);
    pipes.seg([x, 3.05, -7.5], [x, 3.5, -7.5], 0.1, BODY);
  }
  pipeRun(pipes, joints, [[1.2, 3.5, -7.5], [11.5, 3.5, -7.5], [11.5, 3.5, zA[0]], [11.5, bandY(1), zA[0]]], 0.12, BODY);
  // 지붕 대구경 SUS 배관 + 식별 밴드 + 서포트 + 하향 라인
  for (const [z, r, c] of [[-9.5, 0.45, P.blue], [-10.7, 0.38, P.purple], [9.5, 0.45, P.blue], [10.7, 0.38, P.purple]]) {
    pipes.seg([x0 + 0.5, roof + 0.95, z], [x1 - 0.5, roof + 0.95, z], r, BODY);
    for (let x = x0 + 8; x < x1 - 2; x += 15) for (const s of [-1, 1]) fl.member([x + s * 0.05, roof + 0.95, z], [x + s * 0.14, roof + 0.95, z], r * 1.45, r * 1.45, C.susBright);
  }
  for (let x = x0 + 2.5; x <= x1 - 2.5; x += 5) for (const z of [-10.1, 10.1]) boxes.box(x, roof + 0.3, z, 0.3, 0.6, 2.4, C.support);
  pipeRun(pipes, joints, [[x1 - 0.5, roof + 0.95, -9.5], [x1 + 1.1, roof + 0.95, -9.5], [x1 + 1.1, levels[3] + 2, -9.5]], 0.45, BODY);
  pipeRun(pipes, joints, [[x0 + 0.5, roof + 0.95, 10.7], [x0 - 1.1, roof + 0.95, 10.7], [x0 - 1.1, levels[2] + 2, 10.7]], 0.38, BODY);
  pipeRun(pipes, joints, [[x1 - 0.5, roof + 0.95, 9.5], [x1 + 1.1, roof + 0.95, 9.5], [x1 + 1.1, bandY(6), 9.5], [x1 - 1.0, bandY(6), 9.5]], 0.3, BODY);

  layers.add('piping', pipes.build({ cast: true }));
  layers.add('piping', joints.build());
  layers.add('piping', boxes.build({ cast: true }));
  layers.add('piping', fl.build());
  layers.add('piping', wheels.build());
}

/* ───────────── 메인 배관 + 검사 디테일 (Flange / Weld / Support) ───────────── */
export function buildMainPipe(layers) {
  const M = B.mainPipe, r = M.r, y = M.y, zc = M.z;
  const T = B.tank;
  const paint = layers.material('mainPipe', { color: C.mainPipe, side: THREE.DoubleSide, emissive: 0x000000, roughness: 0.5, metalness: 0.55, envMapIntensity: 1.0 });
  const steel = layers.material('mainPipe', { color: 0xffffff, emissive: 0x000000, roughness: 0.4, metalness: 0.4, envMapIntensity: 0.7 });
  const group = new THREE.Group();
  const toX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2);
  const cylX = (rt, rb, len, x, seg = 40, open = false, mat = paint) => {
    const g = new THREE.CylinderGeometry(rt, rb, len, seg, 1, open);
    const m = new THREE.Mesh(g, mat);
    m.quaternion.copy(toX); m.position.set(x, y, zc);
    m.castShadow = true; m.userData.caster = true;
    group.add(m); return m;
  };
  // 메인 런 (-X 끝은 개방 → 카메라가 배관 내부로 진입). 벤트 위치에서 티로 분할.
  const ventX = B.vent.x, teeHalf = 0.26;
  cylX(r, r, (ventX - teeHalf) - M.x0, (M.x0 + ventX - teeHalf) / 2, 40, true);
  cylX(r, r, M.x1 - (ventX + teeHalf), (ventX + teeHalf + M.x1) / 2, 40, true);
  // 티 구간: 크라운(월드 +Y)은 로컬 theta=3π/2. 그 자리에 벤트 분기관 구멍을 냄.
  const hole = 2 * Math.asin(Math.min(0.92, 0.10 / r));
  const teeGeo = new THREE.CylinderGeometry(r, r, teeHalf * 2, 40, 1, true, Math.PI * 1.5 + hole / 2, Math.PI * 2 - hole);
  const tee = new THREE.Mesh(teeGeo, paint);
  tee.quaternion.copy(toX); tee.position.set(ventX, y, zc);
  tee.castShadow = true; tee.userData.caster = true;
  group.add(tee);
  // 엘보 + 기계실 방향 런
  const parts = new Batch(GEO.cyl, paint), balls = new Batch(GEO.sphere, paint);
  parts.seg([M.x1, y, zc], [M.x1, y, T.z], r, 0xffffff);
  parts.seg([M.x1, y, T.z], [T.x - T.r + 0.05, y, T.z], r, 0xffffff);
  balls.sphere([M.x1, y, zc], r * 1.04, 0xffffff);
  balls.sphere([M.x1, y, T.z], r * 1.04, 0xffffff);
  group.add(parts.build({ cast: true }));
  group.add(balls.build());

  // ── 플랜지 연결부 (RF + EPDM 가스켓 + B7 스터드/2H 너트 20EA)
  const fx = B.flangeX;
  const gT = 0.012, rfT = 0.01, flT = 0.085, hubL = 0.12;
  const flangeR = 0.43, rfR = 0.345, boltR = 0.385;
  const gasketMat = layers.material('mainPipe', { color: C.gasket, emissive: 0x000000 });
  cylX(rfR, rfR, gT, fx, 48, false, gasketMat);                                     // EPDM 가스켓
  const rfMat = layers.material('mainPipe', { color: C.susBright, emissive: 0x000000, roughness: 0.18, metalness: 0.95, envMapIntensity: 1.25 });
  for (const s of [-1, 1]) {
    cylX(rfR, rfR, rfT, fx + s * (gT / 2 + rfT / 2), 48, false, rfMat);              // Raised Face
    cylX(flangeR, flangeR, flT, fx + s * (gT / 2 + rfT + flT / 2), 48, false, paint);
    const hubX = fx + s * (gT / 2 + rfT + flT + hubL / 2);
    cylX(s > 0 ? r : 0.35, s > 0 ? 0.35 : r, hubL, hubX, 40);                          // 웰드넥 허브
  }
  const bolts = new Batch(GEO.cylLo, steel), nuts = new Batch(GEO.hex, steel);
  const half = gT / 2 + rfT + flT;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + Math.PI / 20;
    const by = y + Math.cos(a) * boltR, bz = zc + Math.sin(a) * boltR;
    bolts.seg([fx - half - 0.06, by, bz], [fx + half + 0.06, by, bz], 0.016, C.bolt);
    for (const s of [-1, 1]) nuts.member([fx + s * half, by, bz], [fx + s * (half + 0.034), by, bz], 0.03, 0.03, '#5A6068');
  }
  group.add(bolts.build());
  group.add(nuts.build());

  // ── 용접부 (Girth Weld): 비드 + HAZ 변색 밴드
  const wx = B.weldX;
  const weldMat = layers.material('mainPipe', { color: C.weld, emissive: 0x000000, roughness: 0.3, metalness: 0.7 });
  const hazMat = layers.material('mainPipe', { color: '#9C7A4A', emissive: 0x000000 });
  const bead = new THREE.Mesh(new THREE.TorusGeometry(r + 0.002, 0.017, 10, 72), weldMat);
  bead.rotation.y = Math.PI / 2; bead.position.set(wx, y, zc); group.add(bead);
  for (const dx of [-0.012, 0.012]) {
    const rp = new THREE.Mesh(new THREE.TorusGeometry(r + 0.004, 0.009, 6, 72), weldMat);
    rp.rotation.y = Math.PI / 2; rp.position.set(wx + dx, y, zc); group.add(rp);
  }
  cylX(r + 0.0025, r + 0.0025, 0.09, wx, 48, true, hazMat);

  // ── 서포트: 일반 서포트(인스턴스) + 검사 대상 상세 서포트
  const sMat = layers.material('mainPipe', { color: 0xffffff, emissive: 0x000000 });
  const sup = new Batch(GEO.box, sMat), sI = new Batch(GEO.ibeam, sMat), sCyl = new Batch(GEO.cylLo, sMat);
  const pb = y - r;                 // 배관 하단
  const padTop = pb - 0.1, beamTop = padTop - 0.005;
  const span = B.supportSpacing;
  const xs = [];
  let x0s = B.supportX;
  while (x0s - span >= M.x0 + 2.5) x0s -= span;
  for (let x = x0s; x <= M.x1 - 1; x += span) {
    if (Math.abs(x - fx) < 1.2 || Math.abs(x - wx) < 1.2) continue;
    xs.push(x);
    const detailed = Math.abs(x - B.supportX) < 0.01;
    sI.member([x, 0.03, zc], [x, beamTop - 0.2, zc], 0.2, 0.2, C.support);                      // 스탠치언
    sI.member([x, beamTop - 0.1, zc - 0.55], [x, beamTop - 0.1, zc + 0.55], 0.16, 0.2, C.support, new THREE.Vector3(0, 1, 0)); // 크로스빔
    sup.box(x, 0.015, zc, 0.42, 0.03, 0.42, C.support);                                          // 베이스 플레이트
    sup.box(x, padTop + 0.0075, zc, 0.45, 0.015, 0.22, '#9FA6AD');                              // 슈 베이스
    sup.box(x, padTop + 0.06, zc, 0.45, 0.11, 0.022, '#9FA6AD');                                // 슈 웹 (T-Shoe)
    sup.box(x, beamTop + 0.0025, zc, 0.5, 0.005, 0.26, '#F2F2F2');                              // PTFE 슬라이드 패드
    for (const s of [-1, 1]) sup.box(x, beamTop + 0.035, zc + s * 0.134, 0.14, 0.07, 0.04, '#6B7179'); // 가이드
    if (detailed) {
      for (const [dx, dz] of [[0.15, 0.15], [-0.15, 0.15], [0.15, -0.15], [-0.15, -0.15]]) {
        sCyl.seg([x + dx, 0.0, zc + dz], [x + dx, 0.08, zc + dz], 0.014, '#C9CED3');            // 앵커 볼트
        sCyl.member([x + dx, 0.03, zc + dz], [x + dx, 0.055, zc + dz], 0.028, 0.028, '#8E959C');
      }
      sup.box(x, 0.6, zc + 0.12, 0.012, 0.6, 0.14, '#7A8188');                                   // 보강 리브
      sup.box(x + 0.235, beamTop - 0.25, zc, 0.006, 0.1, 0.07, '#FFC000');                       // 식별 태그 (PS-07)
    }
  }
  // 지지간격 치수선 — Line No.1 시방서 SPAN 7.0 m (검사 구간 부근)
  const dimY = 1.15, dimZ = zc - 0.62;
  const dimCv = document.createElement('canvas'); dimCv.width = 256; dimCv.height = 64;
  const dg = dimCv.getContext('2d');
  dg.fillStyle = 'rgba(255,255,255,0.92)'; dg.fillRect(16, 8, 224, 48);
  dg.strokeStyle = '#0B0B0C'; dg.lineWidth = 4; dg.strokeRect(16, 8, 224, 48);
  dg.fillStyle = '#0B0B0C'; dg.font = 'bold 40px Arial'; dg.textAlign = 'center'; dg.textBaseline = 'middle';
  dg.fillText('7.0 m', 128, 34);
  const dimTex = new THREE.CanvasTexture(dimCv); dimTex.colorSpace = THREE.SRGBColorSpace;
  const dimMat = layers.material('mainPipe', { map: dimTex, color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide }, THREE.MeshBasicMaterial);
  const dim = new Batch(new THREE.PlaneGeometry(1, 1), dimMat);
  const qDim = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI));
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], b = xs[i + 1], mid = (a + b) / 2;
    if (Math.abs(mid - B.supportX) > 14) continue;
    sup.box(mid, dimY, dimZ, b - a - 0.06, 0.012, 0.012, '#0B0B0C');
    for (const x of [a, b]) {
      sup.box(x, dimY, dimZ, 0.018, 0.018, 0.22, '#0B0B0C');
      sCyl.seg([x, dimY, dimZ], [x, beamTop + 0.04, zc - 0.18], 0.007, '#0B0B0C');
    }
    dim.trs([mid, dimY + 0.06, dimZ], qDim, [0.95, 0.24, 1], '#ffffff');
  }
  group.add(sup.build({ cast: true }));
  group.add(sI.build({ cast: true }));
  group.add(sCyl.build());
  group.add(dim.build());
  const idBands = new Batch(GEO.cyl, steel);
  for (const x of [M.x0 + 4, -22, -14, 4, 12]) {
    if (x > M.x0 + 0.5 && x < M.x1 - 0.5) idBands.seg([x - 0.08, y, zc], [x + 0.08, y, zc], r * 1.08, '#3A3D42');
  }
  group.add(idBands.build());
  // ── 벤트 + 기수압 테스트 게이지 (본관 상부)
  const ventKit = buildVentStack(layers, group, { x: ventX, y, z: zc, r });
  layers.add('mainPipe', group);
  // 게이지는 레이어 등록 후 추가 → 레이어 opacity/renderOrder 제어에서 제외(항상 불투명), 가시성은 그룹을 따름
  if (ventGauge) group.add(ventGauge);

  return {
    anchors: {
      flange: new THREE.Vector3(fx, y + flangeR, zc - 0.05),
      gasket: new THREE.Vector3(fx, y + rfR * 0.6, zc - rfR * 0.8),
      bolt: new THREE.Vector3(fx + half + 0.02, y - boltR * 0.7, zc - boltR * 0.7),
      weld: new THREE.Vector3(wx, y + r * 0.55, zc - r * 0.85),
      support: new THREE.Vector3(B.supportX, beamTop + 0.02, zc - 0.15),
      shoe: new THREE.Vector3(B.supportX, padTop + 0.05, zc - 0.02),
      base: new THREE.Vector3(B.supportX, 0.04, zc - 0.21),
      vent: new THREE.Vector3(ventX, y + r + 0.22, zc),
      gauge: new THREE.Vector3(ventX - 0.24, y + r + 0.49, zc),
      line1: [-12.5, -20, -4.8, 5, -33, 13].map((x) => new THREE.Vector3(x, y + r + 0.02, zc)),
    },
    updateVent: ventKit.update,
  };
}

let ventGauge = null;
/** 본관 크라운 벤트 노즐 + 테스트 밸브 + 다이어그램 압력 게이지(바늘 애니메이션) */
function buildVentStack(layers, group, { x, y, z, r }) {
  const sus = layers.material('mainPipe', { color: C.susBright, roughness: 0.18, metalness: 0.95, envMapIntensity: 1.2, emissive: 0x000000 });
  const body = layers.material('mainPipe', { color: '#3A4148', roughness: 0.45, metalness: 0.55, envMapIntensity: 0.6, emissive: 0x000000 });
  const cyl = new Batch(GEO.cyl, sus), box = new Batch(GEO.box, body), ball = new Batch(GEO.sphere, body);
  const neckR = 0.072, neckH = 0.16;
  const ny0 = y + r - 0.01, ny1 = ny0 + neckH;
  cyl.seg([x, ny0, z], [x, ny1, z], neckR, C.sus);                         // 벤트 넥
  cyl.seg([x, ny1, z], [x, ny1 + 0.03, z], neckR + 0.025, C.susBright);     // 플랜지
  // 볼 밸브
  const vy = ny1 + 0.09;
  ball.sphere([x, vy, z], 0.07, '#3A4148');
  cyl.seg([x, vy - 0.07, z], [x, vy + 0.08, z], 0.038, '#C5CAD0');
  box.box(x, vy, z + 0.09, 0.028, 0.028, 0.08, '#C5CAD0');                 // 핸들 축
  box.box(x, vy, z + 0.15, 0.12, 0.018, 0.045, '#2E353D');                 // 레버
  // 테스트 니플 (게이지 쪽으로 -X) — 게이지를 스템에서 띄워 명판이 정면 아래에 들어가도록
  const GR = 0.12;                                   // 게이지 반경 (크롬 베젤 포함)
  const gx = x - 0.24, gy = vy + 0.13, gz = z;
  cyl.seg([x, vy + 0.08, z], [x, gy, z], 0.016, C.sus);
  cyl.seg([x, gy, z], [gx + 0.03, gy, z], 0.016, C.sus);
  // 게이지: 레이어 X-ray 디밍과 무관하게 항상 불투명·선명 (레이어 재질/메시 목록에 넣지 않음)
  //  transparent:true + opacity 1 + depthWrite → 반투명 배관 벽 이후(renderOrder 20)에 그려져 벽에 가려 뿌옇게 되지 않음
  const solidBasic = (o) => new THREE.MeshBasicMaterial({ transparent: true, opacity: 1, depthWrite: true, toneMapped: false, ...o });
  const faceTex = makeGaugeFace();
  const faceM = solidBasic({ map: faceTex });
  const caseM = new THREE.MeshStandardMaterial({ color: '#D9DEE2', roughness: 0.18, metalness: 0.9, envMapIntensity: 1.3, emissive: '#5A6066', transparent: true, opacity: 1, depthWrite: true });
  const gRoot = new THREE.Group();
  // 다이얼이 -X(진입 카메라)와 약간 아래를 향함
  gRoot.position.set(gx, gy, gz);
  gRoot.quaternion.setFromEuler(new THREE.Euler(0.38, -Math.PI / 2, 0, 'YXZ'));
  const caseMesh = new THREE.Mesh(new THREE.CylinderGeometry(GR * 1.01, GR * 1.01, 0.05, 48), caseM);
  caseMesh.rotation.x = Math.PI / 2; caseMesh.position.z = -0.005;
  const face = new THREE.Mesh(new THREE.CircleGeometry(GR, 64), faceM);
  face.position.z = 0.0215;
  // 굵은 빨간 바늘 (다이얼 로컬 +Z가 전면, +Y가 위)
  const needleGeo = new THREE.BufferGeometry();
  needleGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.0055, -0.018, 0, 0.0055, -0.018, 0, 0.0016, 0.088, 0,
    -0.0055, -0.018, 0, 0.0016, 0.088, 0, -0.0016, 0.088, 0,
  ], 3));
  const needle = new THREE.Mesh(needleGeo, solidBasic({ color: 0xD0101A, side: THREE.DoubleSide }));
  const nPivot = new THREE.Group();
  nPivot.add(needle);
  nPivot.position.z = 0.024;
  const hub = new THREE.Mesh(new THREE.CircleGeometry(0.011, 24), solidBasic({ color: 0x111111 }));
  hub.position.z = 0.026;
  // 기수압 명판 — 게이지 정면 바로 아래, 같은 방향, 중앙 정렬
  const tagCv = document.createElement('canvas'); tagCv.width = 1024; tagCv.height = 384;
  const tg = tagCv.getContext('2d');
  tg.fillStyle = '#F7DC4A'; tg.fillRect(0, 0, 1024, 384);
  tg.strokeStyle = '#111'; tg.lineWidth = 22; tg.strokeRect(11, 11, 1002, 362);
  tg.fillStyle = '#111'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
  tg.font = '900 124px Arial, sans-serif'; tg.fillText('HYDRO TEST', 512, 128);
  tg.font = '900 112px "Noto Sans KR", sans-serif'; tg.fillText('기수압  15 kg/cm²', 512, 272);
  const tagTex = new THREE.CanvasTexture(tagCv); tagTex.colorSpace = THREE.SRGBColorSpace; tagTex.anisotropy = 16;
  const tagW = 0.24, tagH = tagW * 384 / 1024;
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(tagW, tagH), solidBasic({ map: tagTex }));
  tag.position.set(0, -GR - 0.016 - tagH / 2, 0.012);
  const tagBack = new THREE.Mesh(new THREE.BoxGeometry(tagW + 0.008, tagH + 0.008, 0.006), caseM);
  tagBack.position.set(0, tag.position.y, 0.006);
  gRoot.add(caseMesh, face, nPivot, hub, tagBack, tag);
  gRoot.traverse((o) => { if (o.isMesh) o.renderOrder = 20; });
  ventGauge = gRoot;

  group.add(cyl.build({ cast: true }));
  group.add(box.build({ cast: true }));
  group.add(ball.build({ cast: true }));

  const ZERO = (135 * Math.PI) / 180;    // 0 kg/cm² = 왼쪽 아래
  const SWEEP = (-270 * Math.PI) / 180;  // 시계방향 0→25 kg/cm²
  const TEST = 15 / 25;                // 시험 압력
  let shown = 0;
  return {
    update(time, p) {
      const a = B.vent.start, b = B.vent.end;
      let target = 0.04;
      if (p >= a && p < b) {
        const u = Math.max(0, Math.min(1, (p - a - 0.002) / 0.008));
        target = 0.04 + (TEST - 0.04) * (u * u * (3 - 2 * u));
      } else if (p >= b) target = TEST;
      shown += (target - shown) * 0.12;
      nPivot.rotation.z = ZERO + shown * SWEEP;
    },
  };
}

function makeGaugeFace() {
  // 1024px 고해상 다이얼: 크롬 SUS 베젤 + 흰색 불투명 면 + 굵은 검정 눈금/숫자 + 15 kg/cm² 빨간 밴드
  const N = 1024, cx = N / 2, cy = N / 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d');
  const bez = g.createLinearGradient(0, 0, N, N);
  bez.addColorStop(0, '#FFFFFF'); bez.addColorStop(0.28, '#B9C0C6'); bez.addColorStop(0.5, '#F2F4F6');
  bez.addColorStop(0.72, '#8E969D'); bez.addColorStop(1, '#E6E9EC');
  g.fillStyle = bez; g.beginPath(); g.arc(cx, cy, 511, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#5E666D'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 508, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#6B737A'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 448, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(cx, cy, 444, 0, Math.PI * 2); g.fill();
  // 캔버스는 y-down. 0 = 135°(왼쪽 아래) → 시계방향 270° → 25 = 45°(오른쪽 아래)
  const angOf = (v) => Math.PI * 0.75 + (v / 25) * Math.PI * 1.5;
  // 15 kg/cm² 시험압 빨간 밴드
  g.strokeStyle = '#D0101A'; g.lineWidth = 30;
  g.beginPath(); g.arc(cx, cy, 398, angOf(14.6), angOf(15.4)); g.stroke();
  // 외곽 스케일 아크
  g.strokeStyle = '#111'; g.lineWidth = 6;
  g.beginPath(); g.arc(cx, cy, 418, angOf(0), angOf(25)); g.stroke();
  for (let i = 0; i <= 50; i++) {
    const v = i / 2, ang = angOf(v), ca = Math.cos(ang), sa = Math.sin(ang);
    const major = i % 10 === 0, mid = i % 2 === 0;
    const r0 = major ? 340 : mid ? 372 : 390, r1 = 418;
    g.strokeStyle = v === 15 ? '#D0101A' : '#111';
    g.lineWidth = major ? 16 : mid ? 8 : 5;
    g.beginPath(); g.moveTo(cx + ca * r0, cy + sa * r0); g.lineTo(cx + ca * r1, cy + sa * r1); g.stroke();
    if (major) {
      g.fillStyle = v === 15 ? '#D0101A' : '#111';
      g.font = '900 96px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(v), cx + ca * 262, cy + sa * 262 + 4);
    }
  }
  g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 78px Arial, Helvetica, sans-serif'; g.fillText('kg/cm²', cx, cy + 200);
  g.font = 'bold 46px Arial, Helvetica, sans-serif'; g.fillText('HYDRO TEST', cx, cy + 286);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  return tex;
}

/* ───────────── 기계실 스테인리스 압력용기 (2:1 타원형 경판) ───────────── */
export function buildTank(layers) {
  const T = B.tank;
  const r = T.r, h = T.h, skirtH = T.skirt ?? 1.1;
  const headD = r * 0.5;
  const y0 = skirtH, y1 = skirtH + h;
  const cx = T.x, cz = T.z;
  const hi = layers.Std === THREE.MeshStandardMaterial;
  const PBR = hi ? THREE.MeshStandardMaterial : layers.Std;
  const shellMat = layers.material('tank', {
    color: '#D0D5D9', emissive: 0x000000, roughness: 0.24, metalness: 0.95,
    envMapIntensity: 1.45,
    ...(hi ? { clearcoat: 0.18, clearcoatRoughness: 0.28 } : {}),
  }, hi ? THREE.MeshPhysicalMaterial : layers.Std, { ao: false });
  const miscMat = layers.material('tank', {
    color: 0xffffff, emissive: 0x000000, roughness: 0.3, metalness: 0.9,
    envMapIntensity: 1.2,
  }, PBR, { ao: false });
  const darkMat = layers.material('tank', { color: 0xffffff, emissive: 0x000000, roughness: 0.48, metalness: 0.7, envMapIntensity: 0.7 }, PBR, { ao: false });
  const weldMat = layers.material('tank', { color: C.susDark, emissive: 0x000000, roughness: 0.52, metalness: 0.72 }, PBR, { ao: false });

  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64, 4, false), shellMat);
  shell.position.set(cx, y0 + h / 2, cz);
  shell.castShadow = true; shell.userData.caster = true;
  const headGeo = new THREE.SphereGeometry(r, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const topH = new THREE.Mesh(headGeo, shellMat);
  topH.scale.y = 0.5; topH.position.set(cx, y1, cz);
  topH.castShadow = true; topH.userData.caster = true;
  const botH = new THREE.Mesh(headGeo, shellMat);
  botH.scale.y = 0.5; botH.rotation.x = Math.PI; botH.position.set(cx, y0, cz);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.07, skirtH - 0.05, 48, 1, true), shellMat);
  skirt.position.set(cx, (skirtH - 0.05) / 2 + 0.05, cz);
  skirt.castShadow = true; skirt.userData.caster = true;
  g.add(shell, topH, botH, skirt);

  const box = new Batch(GEO.box, miscMat), cyl = new Batch(GEO.cyl, miscMat);
  const dark = new Batch(GEO.box, darkMat), dCyl = new Batch(GEO.cylLo, darkMat);
  const torusGeo = new THREE.TorusGeometry(1, 0.012, 8, 48);
  const welds = new Batch(torusGeo, weldMat);
  const qX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);

  cyl.trs([cx, 0.07, cz], null, [r + 0.16, 0.14, r + 0.16], C.susDark);
  box.box(cx, 0.05, cz, r * 2.7, 0.1, r * 2.7, '#C5C8CC');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x = cx + Math.cos(a) * (r + 0.13), z = cz + Math.sin(a) * (r + 0.13);
    dCyl.seg([x, 0, z], [x, 0.22, z], 0.024, '#8A9198');
    dCyl.member([x, 0.17, z], [x, 0.23, z], 0.044, 0.044, '#6E757D');
  }
  // 스커트 점검구 (카메라 쪽)
  const oa = -0.55;
  dark.box(cx + Math.cos(oa) * (r + 0.02), 0.52, cz + Math.sin(oa) * (r + 0.02), 0.72, 0.72, 0.1, '#1A1D22');
  box.box(cx + Math.cos(oa) * (r + 0.05), 0.52, cz + Math.sin(oa) * (r + 0.05), 0.86, 0.86, 0.06, C.susDark);

  for (const y of [y0, y0 + h * 0.33, y0 + h * 0.67, y1]) welds.trs([cx, y, cz], qX, [r + 0.004, r + 0.004, r + 0.004], C.susDark);
  for (const y of [y0 + h * 0.18, y0 + h * 0.82]) cyl.trs([cx, y, cz], null, [r + 0.05, 0.055, r + 0.05], C.susDark);

  const nozzle = (x, y, z, dx, dy, dz, len, nr) => {
    const L = Math.hypot(dx, dy, dz) || 1;
    dx /= L; dy /= L; dz /= L;
    const b = [x + dx * len, y + dy * len, z + dz * len];
    cyl.seg([x, y, z], b, nr, C.sus);
    cyl.member([b[0] - dx * 0.04, b[1] - dy * 0.04, b[2] - dz * 0.04], [b[0] + dx * 0.04, b[1] + dy * 0.04, b[2] + dz * 0.04], nr * 1.7, nr * 1.7, C.susBright);
    return b;
  };
  nozzle(cx - r, B.mainPipe.y, cz, -1, 0, 0, 0.42, B.mainPipe.r * 0.95);
  nozzle(cx, 1.35, cz + r, 0, 0, 1, 0.4, 0.2);
  nozzle(cx + r, 1.2, cz, 1, 0, 0, 0.4, 0.2);
  const psv = nozzle(cx + 0.45, y1 + headD * 0.55, cz, 0, 1, 0, 0.26, 0.09);
  box.box(cx + 0.45, psv[1] + 0.16, cz, 0.22, 0.26, 0.16, C.susDark);
  cyl.seg([cx + 0.45, psv[1] + 0.28, cz], [cx + 0.9, psv[1] + 0.28, cz], 0.05, C.sus);
  cyl.seg([cx + 0.9, psv[1] + 0.28, cz], [cx + 0.9, psv[1] + 0.02, cz], 0.05, C.sus);
  nozzle(cx, y1 + headD * 0.72, cz, 0, 1, 0, 0.14, 0.055);

  // 사이드 맨웨이 (카메라 방향)
  const ma = -0.85, md = [Math.cos(ma), 0, Math.sin(ma)];
  const mx = cx + md[0] * r, mz = cz + md[2] * r, my = y0 + h * 0.45;
  cyl.member([mx, my, mz], [mx + md[0] * 0.18, my, mz + md[2] * 0.18], 0.38, 0.38, C.sus);
  cyl.member([mx + md[0] * 0.18, my, mz + md[2] * 0.18], [mx + md[0] * 0.24, my, mz + md[2] * 0.24], 0.52, 0.52, C.susBright);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const ux = -md[2], uz = md[0];
    const bx = mx + md[0] * 0.21 + ux * Math.cos(a) * 0.44;
    const by = my + Math.sin(a) * 0.44;
    const bz = mz + md[2] * 0.21 + uz * Math.cos(a) * 0.44;
    dCyl.member([bx - md[0] * 0.04, by, bz - md[2] * 0.04], [bx + md[0] * 0.06, by, bz + md[2] * 0.06], 0.028, 0.028, '#6E757D');
  }

  // 액면계 (사이드 글라스)
  const ga = ma - 0.55;
  const lx = cx + Math.cos(ga) * (r + 0.14), lz = cz + Math.sin(ga) * (r + 0.14);
  const gY0 = y0 + 0.3, gY1 = y1 - 0.2;
  cyl.seg([lx, gY0, lz], [lx, gY1, lz], 0.055, '#9AA3AA');
  cyl.seg([cx + Math.cos(ga) * r, gY0 + 0.15, cz + Math.sin(ga) * r], [lx, gY0 + 0.15, lz], 0.03, C.sus);
  cyl.seg([cx + Math.cos(ga) * r, gY1 - 0.15, cz + Math.sin(ga) * r], [lx, gY1 - 0.15, lz], 0.03, C.sus);

  // 압력계
  const gx = cx + md[0] * (r + 0.22), gz = cz + md[2] * (r + 0.22), gy = y0 + h * 0.72;
  cyl.seg([cx + md[0] * r, gy, cz + md[2] * r], [gx, gy, gz], 0.025, C.sus);
  const gaugeCv = document.createElement('canvas'); gaugeCv.width = gaugeCv.height = 128;
  const gg = gaugeCv.getContext('2d');
  gg.fillStyle = '#f4f6f8'; gg.beginPath(); gg.arc(64, 64, 60, 0, Math.PI * 2); gg.fill();
  gg.strokeStyle = '#333'; gg.lineWidth = 4; gg.stroke();
  gg.strokeStyle = '#222'; gg.lineWidth = 2;
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.75 + i * (Math.PI * 1.5 / 8);
    gg.beginPath(); gg.moveTo(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42); gg.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); gg.stroke();
  }
  gg.strokeStyle = '#c41218'; gg.lineWidth = 3;
  gg.beginPath(); gg.moveTo(64, 64); gg.lineTo(64 + Math.cos(Math.PI * 1.15) * 36, 64 + Math.sin(Math.PI * 1.15) * 36); gg.stroke();
  gg.fillStyle = '#111'; gg.font = 'bold 14px sans-serif'; gg.textAlign = 'center'; gg.fillText('MPa', 64, 100);
  const gTex = new THREE.CanvasTexture(gaugeCv); gTex.colorSpace = THREE.SRGBColorSpace;
  const gMat = layers.material('tank', { map: gTex, color: 0xffffff }, THREE.MeshBasicMaterial, { ao: false });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), gMat);
  dial.position.set(gx + md[0] * 0.02, gy, gz + md[2] * 0.02);
  dial.lookAt(gx + md[0], gy, gz + md[2]);
  g.add(dial);
  cyl.member([gx, gy, gz], [gx + md[0] * 0.03, gy, gz + md[2] * 0.03], 0.12, 0.12, C.susDark);

  // 사다리 + 케이지 + 상부 플랫폼
  const ladX = cx + r + 0.1;
  for (const s of [-1, 1]) box.box(ladX, (0.3 + y1 - 0.15) / 2, cz + s * 0.2, 0.04, y1 - 0.2, 0.04, C.susDark);
  for (let yy = 0.4; yy < y1 - 0.15; yy += 0.28) box.box(ladX, yy, cz, 0.03, 0.03, 0.4, C.susDark);
  const hoopGeo = new THREE.TorusGeometry(0.42, 0.018, 6, 20);
  const hoops = new Batch(hoopGeo, miscMat);
  const qZ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
  for (let yy = y0 + 1.3; yy < y1 - 0.2; yy += 0.65) hoops.trs([ladX + 0.15, yy, cz], qZ, [1, 1, 1], C.susDark);

  const platY = y1 - 0.06;
  for (let i = -5; i <= 3; i++) {
    const a = ma + i * 0.2;
    box.box(cx + Math.cos(a) * (r + 0.48), platY, cz + Math.sin(a) * (r + 0.48), 0.55, 0.05, 0.38, C.susDark);
    box.box(cx + Math.cos(a) * (r + 0.72), platY + 0.55, cz + Math.sin(a) * (r + 0.72), 0.035, 1.05, 0.035, C.sus);
    box.box(cx + Math.cos(a) * (r + 0.72), platY + 1.08, cz + Math.sin(a) * (r + 0.72), 0.08, 0.03, 0.22, C.sus);
  }

  // 명판
  const np = document.createElement('canvas'); np.width = 512; np.height = 280;
  const ng = np.getContext('2d');
  ng.fillStyle = '#d8dce0'; ng.fillRect(0, 0, 512, 280);
  ng.strokeStyle = '#6a7178'; ng.lineWidth = 10; ng.strokeRect(8, 8, 496, 264);
  ng.fillStyle = '#1a1d22';
  ng.font = 'bold 36px sans-serif'; ng.textAlign = 'center';
  ng.fillText('PRESSURE VESSEL', 256, 70);
  ng.font = 'bold 32px sans-serif'; ng.fillText('압력용기  ·  SUS 304', 256, 118);
  ng.font = '22px sans-serif';
  ng.fillText('DESIGN P  1.0 MPa     CAP.  28 m³', 256, 170);
  ng.font = 'bold 24px sans-serif'; ng.fillText('HQ  ·  주식회사 에이치큐', 256, 222);
  const nTex = new THREE.CanvasTexture(np); nTex.colorSpace = THREE.SRGBColorSpace;
  const nMat = layers.material('tank', { map: nTex, color: 0xffffff }, THREE.MeshBasicMaterial, { ao: false });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.4), nMat);
  const na = ma + 0.55;
  plate.position.set(cx + Math.cos(na) * (r + 0.03), y0 + 1.15, cz + Math.sin(na) * (r + 0.03));
  plate.lookAt(cx + Math.cos(na) * (r + 1), y0 + 1.15, cz + Math.sin(na) * (r + 1));
  g.add(plate);

  g.add(box.build({ cast: true }), cyl.build({ cast: true }), dark.build(), dCyl.build(), welds.build(), hoops.build());
  layers.add('tank', g);

  const fillH = gY1 - gY0;
  const fillMat = new THREE.MeshLambertMaterial({ color: C.fluid, emissive: new THREE.Color(C.fluid).multiplyScalar(0.5), transparent: true, opacity: 0.9, depthWrite: false });
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1, 16), fillMat);
  fill.position.set(lx, gY0, lz); fill.renderOrder = 6; fill.visible = false;
  layers.scene.add(fill);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const gx2 = cv.getContext('2d'); const rg = gx2.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(180,220,235,0.7)'); rg.addColorStop(0.4, 'rgba(140,180,200,0.25)'); rg.addColorStop(1, 'rgba(140,180,200,0)');
  gx2.fillStyle = rg; gx2.fillRect(0, 0, 128, 128);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  glow.scale.set(6.5, 8, 1); glow.position.set(cx, y0 + h / 2, cz); glow.renderOrder = 7; glow.visible = false;
  layers.scene.add(glow);
  return {
    shellMat,
    setFill(level, glowAmt) {
      fill.visible = level > 0.005;
      fill.scale.y = Math.max(0.001, level * fillH);
      fill.position.y = gY0 + fill.scale.y / 2;
      glow.visible = glowAmt > 0.01;
      glow.material.opacity = glowAmt * 0.7;
    },
  };
}


/* ───────────── 유체 흐름 (셰이더 튜브 + 파티클) ───────────── */
export function buildFluid(layers) {
  const M = B.mainPipe, T = B.tank, y = M.y, rc = 0.4;
  const V = (x, z) => new THREE.Vector3(x, y, z);
  const path = new THREE.CurvePath();
  path.add(new THREE.LineCurve3(V(M.x0, M.z), V(M.x1 - rc, M.z)));
  path.add(new THREE.QuadraticBezierCurve3(V(M.x1 - rc, M.z), V(M.x1, M.z), V(M.x1, M.z - rc)));
  path.add(new THREE.LineCurve3(V(M.x1, M.z - rc), V(M.x1, T.z + rc)));
  path.add(new THREE.QuadraticBezierCurve3(V(M.x1, T.z + rc), V(M.x1, T.z), V(M.x1 + rc, T.z)));
  path.add(new THREE.LineCurve3(V(M.x1 + rc, T.z), V(T.x - T.r + 0.3, T.z)));
  const length = path.getLength();

  const uniforms = {
    uTime: { value: 0 }, uFill: { value: 0 }, uOpacity: { value: 0 }, uLen: { value: length },
    uColor: { value: new THREE.Color(C.fluid) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0);
        vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uFill, uOpacity, uLen; uniform vec3 uColor;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        if (vUv.x > uFill) discard;
        float s = fract(vUv.x * uLen / 1.4 - uTime * 1.6);
        float band = smoothstep(0.0, 0.2, s) * smoothstep(1.0, 0.55, s);
        float head = smoothstep(uFill - 0.025, uFill, vUv.x);
        float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
        vec3 col = uColor * (0.6 + 0.55 * band) + vec3(0.9, 1.0, 1.0) * (head * 0.9 + fres * 0.35);
        gl_FragColor = vec4(col, uOpacity * clamp(0.5 + 0.3 * band + 0.4 * fres + head, 0.0, 1.0));
      }`,
  });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 420, 0.12, 14, false), mat);
  tube.renderOrder = 8; tube.frustumCulled = false; tube.visible = false;
  layers.scene.add(tube);

  // 파티클 (Points + 가산 글로우 스프라이트, 1 드로우콜) — 배관 내부 근접 시에도 부드럽게 보이도록
  const N = QUALITY.fluidParticles;
  const pcv = document.createElement('canvas'); pcv.width = pcv.height = 64;
  const pg = pcv.getContext('2d'); const prg = pg.createRadialGradient(32, 32, 0, 32, 32, 32);
  prg.addColorStop(0, 'rgba(255,255,255,1)'); prg.addColorStop(0.3, 'rgba(200,245,255,0.6)'); prg.addColorStop(1, 'rgba(120,220,255,0)');
  pg.fillStyle = prg; pg.fillRect(0, 0, 64, 64);
  const pMat = new THREE.PointsMaterial({ size: 0.07, map: new THREE.CanvasTexture(pcv), color: '#D8F7FF', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pPos = new Float32Array(N * 3);
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
  const parts = new THREE.Points(pGeo, pMat);
  parts.renderOrder = 9; parts.frustumCulled = false; parts.visible = false;
  const seeds = Array.from({ length: N }, (_, i) => ({ u: i / N, a: Math.random() * Math.PI * 2, rr: Math.random() * 0.1, v: 0.9 + Math.random() * 0.3 }));
  layers.scene.add(parts);
  const pt = new THREE.Vector3(), tg = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  return {
    path, length,
    update(time, fill, opacity) {
      const vis = opacity > 0.01 && fill > 0.001;
      tube.visible = parts.visible = vis;
      if (!vis) return;
      uniforms.uTime.value = time; uniforms.uFill.value = fill; uniforms.uOpacity.value = opacity;
      pMat.opacity = opacity * 0.95;
      const speed = 4.0 / length;
      for (let i = 0; i < N; i++) {
        const sd = seeds[i];
        const u = (sd.u + time * speed * sd.v) % 1;
        if (u > fill) { pPos[i * 3 + 1] = -9999; continue; }
        path.getPointAt(u, pt);
        path.getTangentAt(u, tg);
        side.crossVectors(tg, up).normalize();
        pt.addScaledVector(side, Math.cos(sd.a) * sd.rr).addScaledVector(up, Math.sin(sd.a) * sd.rr);
        pPos[i * 3] = pt.x; pPos[i * 3 + 1] = pt.y; pPos[i * 3 + 2] = pt.z;
      }
      pGeo.attributes.position.needsUpdate = true;
    },
  };
}

/* ───────────── 시스템실링 (System Ceiling) — 최상층 클린룸 천장 그리드 + FFU ───────────── */
export function buildCeiling(layers) {
  const { levels } = dims();
  const Z = B.cleanZone, m = 1.2;                 // 1200 모듈 그리드
  const yc = levels[6] + 3.0;                      // 천장 높이 (최상층 바닥 + 3.0m)
  const mat = layers.material('ceiling', { color: 0xffffff, emissive: 0x000000, roughness: 0.5, metalness: 0.3 });
  // FFU 필터 면 텍스처 (타공 패턴 + 프레임) — 발광 느낌을 위해 인스턴스 컬러 > 1.0 사용
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  g.fillStyle = '#F4FAFF'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(120,150,175,0.35)';
  for (let yy = 6; yy < 60; yy += 4) for (let xx = 6; xx < 60; xx += 4) g.fillRect(xx, yy, 1.5, 1.5);
  g.strokeStyle = 'rgba(90,110,130,0.7)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 61, 61);
  const ffuTex = new THREE.CanvasTexture(cv); ffuTex.colorSpace = THREE.SRGBColorSpace;
  const glowMat = layers.material('ceiling', { color: 0xffffff, map: ffuTex }, THREE.MeshBasicMaterial);
  const lineMat = layers.material('ceiling', { color: 0xffffff }, THREE.MeshBasicMaterial);
  const FACE = new THREE.Color(1.25, 1.35, 1.45), LED = new THREE.Color(1.6, 1.6, 1.6);
  const bars = new Batch(GEO.box, mat), faces = new Batch(GEO.box, glowMat), leds = new Batch(GEO.box, lineMat);
  const bodies = bars, panels = bars;
  const nx = Math.floor((Z.x1 - Z.x0) / m), nz = Math.floor((Z.z1 - Z.z0) / m);
  const x0 = (Z.x0 + Z.x1) / 2 - (nx * m) / 2, z0 = (Z.z0 + Z.z1) / 2 - (nz * m) / 2;
  for (let i = 0; i <= nx; i++) bars.box(x0 + i * m, yc, (Z.z0 + Z.z1) / 2, 0.05, 0.08, nz * m, C.ceilingGrid);
  for (let j = 0; j <= nz; j++) bars.box((Z.x0 + Z.x1) / 2, yc, z0 + j * m, nx * m, 0.08, 0.05, C.ceilingGrid);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = x0 + (i + 0.5) * m, z = z0 + (j + 0.5) * m;
    const ffu = (j % 3 !== 1) && !(i % 6 === 5);   // FFU 커버리지 약 60% (블랭크 패널 열 = 조명/스프링클러 라인)
    if (ffu) {
      bodies.box(x, yc + 0.24, z, 1.1, 0.36, 1.1, C.ffu);
      bodies.box(x, yc + 0.47, z, 0.42, 0.1, 0.42, '#9AA4AE');          // 팬 모터 커버
      faces.box(x, yc - 0.03, z, 1.08, 0.02, 1.08, FACE);                // 필터 면 (발광)
    } else {
      panels.box(x, yc + 0.01, z, 1.12, 0.03, 1.12, C.ceilingPanel);
      if (i % 2 === 0) leds.box(x, yc - 0.03, z, 1.0, 0.02, 0.12, LED);    // LED 라인 조명
    }
  }
  // 행거 (전산볼트) — 4모듈마다
  for (let i = 0; i <= nx; i += 4) for (let j = 0; j <= nz; j += 4) bars.box(x0 + i * m, (yc + levels[7] - 0.6) / 2, z0 + j * m, 0.03, levels[7] - 0.6 - yc, 0.03, '#8E979F');
  layers.add('ceiling', bars.build({ cast: true }));
  layers.add('ceiling', faces.build());
  layers.add('ceiling', leds.build());
}

/* ───────────── DCC (Dry Cooling Coil) — 천장 하부 리턴 구간 코일 뱅크 + 냉수 헤더 ───────────── */
export function buildDCC(layers) {
  const { levels } = dims();
  const Z = B.cleanZone;
  const yb = levels[6] + 0.35, h = 2.5, w = 2.3, gap = 0.18;
  const mat = layers.material('dcc', { color: 0xffffff, emissive: 0x000000, roughness: 0.42, metalness: 0.55 });
  const box = new Batch(GEO.box, mat), cyl = new Batch(GEO.cylLo, mat), pipes = new Batch(GEO.cyl, mat), balls = new Batch(GEO.sphere, mat);
  const fins = box;
  for (const side of [-1, 1]) {
    const z = side * 12.7, face = -side;           // 코일 면이 건물 안쪽(클린룸)을 향함
    const n = Math.floor((Z.x1 - Z.x0) / (w + gap));
    for (let i = 0; i < n; i++) {
      const x = Z.x0 + (w + gap) * (i + 0.5);
      box.box(x, yb + h / 2, z, w, h, 0.42, C.dccFin);                         // 코일 블록
      for (const s of [-1, 1]) box.box(x + s * (w / 2 - 0.04), yb + h / 2, z, 0.08, h + 0.04, 0.48, C.dccFrame); // 측판
      box.box(x, yb + h + 0.03, z, w + 0.04, 0.08, 0.5, C.dccFrame);            // 상판
      box.box(x, yb - 0.06, z + face * 0.05, w + 0.1, 0.12, 0.62, '#5E6973');   // 드레인 팬
      for (let k = 1; k < 16; k++) fins.box(x - w / 2 + k * (w / 16), yb + h / 2, z + face * 0.215, 0.012, h - 0.12, 0.01, '#8C98A4'); // 핀 라인
      for (let k = 0; k < 5; k++) cyl.member([x - w / 2 - 0.02, yb + 0.35 + k * 0.45, z - 0.12], [x - w / 2 - 0.02, yb + 0.35 + k * 0.45, z + 0.12], 0.05, 0.05, C.dccCoil); // U-벤드
      // 헤더 연결 (공급: 하부 / 환수: 상부)
      pipes.seg([x + w / 2 - 0.25, yb + 0.25, z - side * 0.3], [x + w / 2 - 0.25, yb + 0.25, z - side * 0.62], 0.045, B.colors.pipes.blue);
      pipes.seg([x + w / 2 - 0.25, yb + h - 0.25, z - side * 0.3], [x + w / 2 - 0.25, yb + h - 0.25, z - side * 0.62], 0.045, B.colors.pipes.orange);
    }
    // 냉수 공급(청) / 환수(주황) 헤더
    pipes.seg([Z.x0 - 0.6, yb + 0.25, z - side * 0.62], [Z.x1 + 0.6, yb + 0.25, z - side * 0.62], 0.11, B.colors.pipes.blue);
    pipes.seg([Z.x0 - 0.6, yb + h - 0.25, z - side * 0.62], [Z.x1 + 0.6, yb + h - 0.25, z - side * 0.62], 0.11, B.colors.pipes.orange);
    for (let x = Z.x0 + 1; x < Z.x1; x += 5) {
      box.box(x, yb + 0.1, z - side * 0.62, 0.08, 0.2, 0.3, C.support);
      box.box(x, yb + h + 0.35, z - side * 0.62, 0.05, 0.5, 0.05, C.support);
    }
    balls.sphere([Z.x1 + 0.6, yb + 0.25, z - side * 0.62], 0.12, B.colors.pipes.blue);
    balls.sphere([Z.x1 + 0.6, yb + h - 0.25, z - side * 0.62], 0.12, B.colors.pipes.orange);
  }
  layers.add('dcc', box.build({ cast: true }));
  layers.add('dcc', cyl.build());
  layers.add('dcc', pipes.build({ cast: true }));
  layers.add('dcc', balls.build());
}

/* ───────────── 1번 배관 표식 (Pipe Marker) — 캔버스 텍스처 1장, 인스턴스 1 드로우콜 ───────────── */
export function buildLineMarkers(layers) {
  const M = B.mainPipe;
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 160;
  const g = cv.getContext('2d');
  g.fillStyle = '#1F7A3A'; g.fillRect(0, 0, 1024, 160);
  g.fillStyle = '#FFFFFF';
  // 화살표 = 기계실(+X) 방향. 위에서 배관 축을 따라 읽힘.
  g.beginPath(); g.moveTo(100, 80); g.lineTo(28, 26); g.lineTo(28, 134); g.closePath(); g.fill();
  g.font = 'bold 74px Arial'; g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillText('배관', 116, 84);
  g.font = 'bold 54px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  g.fillText('CWS DN600', 400, 86);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = layers.material('mainPipe', { color: 0xffffff, map: tex, side: THREE.FrontSide, opacity: 1 }, THREE.MeshBasicMaterial);
  // 상부만. 배관 원주를 따라 살짝 굽힌 띠. 측면 스티커 없음.
  // 로컬: Plane XY(+Z 면) → qTop 으로 배관 천장(+Y)에 얹음. Y(폭)를 원주로 굽힘.
  const len = 2.15, halfW = 0.15, segs = 20, rr = M.r + 0.007;
  const geo = new THREE.PlaneGeometry(len, halfW * 2, 1, segs);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const phi = y / rr; // 폭을 원호각으로
    // 로컬 +Z가 바깥(+Y 월드)이 되도록, 가장자리가 배관 쪽으로 말리게 -Z로 굽힘
    pos.setXYZ(i, x, rr * Math.sin(phi), rr * (Math.cos(phi) - 1));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const b = new Batch(geo, mat);
  const qTop = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  for (const x of [-33, -20, -12.5, -4.8, 5, 13]) {
    if (x > M.x0 + 1 && x < M.x1 - 1) b.trs([x, M.y + M.r, M.z], qTop, [1, 1, 1], '#ffffff');
  }
  layers.add('mainPipe', b.build());
}

/* ───────────── 순환 펌프 (기계실, 압력용기 옆) ───────────── */
export function buildPump(layers) {
  const L = B.loop, T = B.tank;
  const brushed = makeBrushedSUS([1, 4]);
  const mat = layers.material('tank', { color: 0xffffff, emissive: 0x000000, roughness: 0.3, metalness: 0.88, envMapIntensity: 1.1, map: brushed.map, roughnessMap: brushed.rough });
  const cyl = new Batch(GEO.cyl, mat), box = new Batch(GEO.box, mat);
  const px = T.x, pz = L.pumpZ, py = 0.9, ny = (T.skirt ?? 1.1) + 0.25;
  box.box(px - 0.7, 0.15, pz, 3.0, 0.3, 1.2, '#6E757D');
  cyl.member([px - 0.42, py, pz], [px + 0.42, py, pz], 0.44, 0.44, C.pump);
  cyl.member([px - 0.46, py, pz], [px - 0.66, py, pz], 0.2, 0.2, C.susBright);
  cyl.member([px - 0.7, py, pz], [px - 1.95, py, pz], 0.36, 0.36, '#2E3B47');
  for (let k = 0; k < 6; k++) box.box(px - 0.85 - k * 0.2, py, pz, 0.04, 0.82, 0.82, '#3D4A56');
  cyl.seg([px, ny, T.z + T.r], [px, ny, pz], 0.2, C.sus);
  cyl.seg([px, ny, pz], [px, py, pz], 0.2, C.sus);
  // 토출~입상관은 별도 레이어: 순환 구간에서는 숨겨 글로우 튜브가 보이게
  const loopMat = layers.material('loopPipe', { color: 0xffffff, emissive: 0x000000, roughness: 0.3, metalness: 0.88, envMapIntensity: 1.1, map: brushed.map, roughnessMap: brushed.rough });
  const loopCyl = new Batch(GEO.cyl, loopMat), loopBall = new Batch(GEO.sphere, loopMat);
  loopCyl.seg([px + 0.42, py, pz], [L.riserX, py, pz], 0.2, C.sus);
  loopCyl.seg([L.riserX, py, pz], [L.riserX, B.levels[6] + 2.0, pz], 0.2, C.sus);
  loopBall.sphere([L.riserX, py, pz], 0.22, C.sus);
  for (const y of B.levels.slice(1, 7)) box.box(L.riserX, y + 0.1, pz, 0.7, 0.12, 0.7, C.support);
  const ball = new Batch(GEO.sphere, mat);
  ball.sphere([px, ny, pz], 0.22, C.sus);
  layers.add('tank', ball.build());
  layers.add('tank', cyl.build({ cast: true }));
  layers.add('tank', box.build({ cast: true }));
  layers.add('loopPipe', loopCyl.build({ cast: true }));
  layers.add('loopPipe', loopBall.build());
}

/* ───────────── 덕트 (갈바 / 코팅 PVDF / FM PVC) ───────────── */
export function buildDucts(layers) {
  const { levels, roof, L } = dims();
  const x0 = -L / 2 + 1.0, x1 = L / 2 - 1.0;
  const hi = layers.Std === THREE.MeshStandardMaterial;
  const PBR = hi ? THREE.MeshStandardMaterial : layers.Std;
  const spangle = makeSpangleMap([4, 4]);
  const mGalva = layers.material('duct', { color: C.ductGalva, emissive: 0x000000, roughness: 0.42, metalness: 0.72, envMapIntensity: 0.9, map: spangle }, PBR);
  const mCoat = layers.material('duct', { color: C.ductCoated, emissive: 0x000000, roughness: 0.48, metalness: 0.18, envMapIntensity: 0.35 }, PBR);
  const mPvc = layers.material('duct', { color: 0xffffff, emissive: 0x000000, roughness: 0.58, metalness: 0.04, envMapIntensity: 0.15 }, PBR);
  const mMisc = layers.material('duct', { color: 0xffffff, emissive: 0x000000, roughness: 0.5, metalness: 0.35, envMapIntensity: 0.5 }, PBR);

  const gBox = new Batch(GEO.box, mGalva), gCyl = new Batch(GEO.cylLo, mGalva);
  const cBox = new Batch(GEO.box, mCoat), cCyl = new Batch(GEO.cylLo, mCoat);
  const pCyl = new Batch(GEO.cylLo, mPvc);
  const misc = new Batch(GEO.box, mMisc);

  const hanger = (cx, top, cy, cz, sx, sz) => {
    const rodH = top - (cy + 0.02);
    if (rodH < 0.12) return;
    for (const s of [-1, 1]) misc.box(cx + s * sx * 0.36, cy + 0.02 + rodH / 2, cz, 0.028, rodH, 0.028, '#8A9198');
    misc.box(cx, cy - 0.035, cz, sx + 0.14, 0.03, sz + 0.14, '#8A9198');
  };
  const damper = (box, x, y, z, w, h, alongX = true) => {
    box.box(x, y, z, alongX ? 0.18 : w + 0.04, h + 0.06, alongX ? w + 0.04 : 0.18, '#9AA3AA');
    misc.box(x, y + h * 0.55, z + (alongX ? w * 0.55 : 0), 0.06, 0.08, 0.16, '#5C636A');
  };

  const rectX = (box, hang, xa, xb, y, z, w, h, slab, col, joints = true) => {
    const mid = (xa + xb) / 2, len = Math.abs(xb - xa);
    if (len < 0.2) return;
    box.box(mid, y, z, len, h, w, col);
    if (joints) for (let x = Math.min(xa, xb) + 1.15; x < Math.max(xa, xb) - 0.3; x += 1.15) box.box(x, y, z, 0.04, h + 0.06, w + 0.06, col);
    for (let x = Math.min(xa, xb) + 1.6; x < Math.max(xa, xb); x += 3.0) hanger(x, slab, y + h / 2, z, w, w);
  };
  const rectZ = (box, hang, za, zb, y, x, w, h, slab, col) => {
    const mid = (za + zb) / 2, len = Math.abs(zb - za);
    if (len < 0.2) return;
    box.box(x, y, mid, w, h, len, col);
    for (let z = Math.min(za, zb) + 1.15; z < Math.max(za, zb) - 0.3; z += 1.15) box.box(x, y, z, w + 0.06, h + 0.06, 0.04, col);
    for (let z = Math.min(za, zb) + 1.6; z < Math.max(za, zb); z += 3.0) hanger(x, slab, y + h / 2, z, w, w);
  };

  // 갈바: 급기 z=4.97, 환기 z=-4.0, 라이저 샤프트 x=-15.5 / 14.0
  const zS = 4.97, zR = -4.0, wS = 0.78, hS = 0.55, wR = 0.9, hR = 0.62;
  const risers = [-15.5, 14.0];
  for (let ti = 1; ti <= 6; ti++) {
    const slab = levels[ti + 1] ? levels[ti + 1] - 0.14 : roof;
    const y = slab - 1.15;
    rectX(gBox, true, x0, x1, y, zS, wS, hS, slab, C.ductGalva);
    rectX(gBox, true, x0, x1, y, zR, wR, hR, slab, C.ductGalva);
    if (ti % 2 === 0) damper(gBox, -8 + ti, y, zS, wS, hS, true);
    if (ti % 2 === 1) damper(gBox, 6 - ti, y, zR, wR, hR, true);
    // Z 분기 (스파이럴 가지 전 사각 테이크오프)
    for (const x of [-27.5, -7.5, 2.5, 22.5]) {
      rectZ(gBox, true, zR + 0.5, zS - 0.5, y - 0.12, x, 0.55, 0.42, slab, C.ductGalva);
      gCyl.seg([x, y - 0.12, zS - 0.2], [x, y - 0.12, zS + 2.4], 0.16, C.ductGalva);
      gCyl.seg([x, y - 0.12, zR + 0.2], [x, y - 0.12, zR - 2.2], 0.18, C.ductGalva);
    }
  }
  // 수직 라이저 (사각) + 지붕 MAU 연결
  for (const rx of risers) {
    for (const [z, w, h] of [[zS, 0.95, 0.85], [zR, 1.05, 0.9]]) {
      const yMid = (1.2 + roof + 0.4) / 2, ht = roof + 0.4 - 1.2;
      gBox.box(rx, yMid, z, w, ht, h, C.ductGalva);
      gBox.box(rx, roof + 0.55, z + Math.sign(z) * 0.9, w * 0.9, 0.7, 1.6, C.ductGalva);
    }
    // 층 관통 보강 칼라
    for (const Lv of levels.slice(1)) {
      gBox.box(rx, Lv, zS, 1.15, 0.12, 1.05, C.ductGalva);
      gBox.box(rx, Lv, zR, 1.25, 0.12, 1.15, C.ductGalva);
    }
  }

  // 코팅 덕트: 공정 배기 (z≈-2.5), 라이저 x=-16.5 / 16.5
  const zC = -2.55;
  for (let ti = 1; ti <= 6; ti++) {
    const slab = levels[ti + 1] ? levels[ti + 1] - 0.14 : roof;
    const y = slab - 0.72;
    rectX(cBox, true, -28, 20, y, zC, 0.62, 0.48, slab, C.ductCoated);
    damper(cBox, -10 + ti * 2, y, zC, 0.62, 0.48, true);
    for (const x of [-25.5, -5.5, 4.5]) {
      cCyl.seg([x, y, zC], [x, levels[ti] + 2.3, zC], 0.14, C.ductCoated);
      cCyl.seg([x, levels[ti] + 2.3, zC], [x, levels[ti] + 2.3, zC + 0.7], 0.14, C.ductCoated);
    }
  }
  for (const rx of [-16.5, 16.5]) {
    cBox.box(rx, (2.0 + roof + 1.6) / 2, zC, 0.7, roof + 1.6 - 2.0, 0.62, C.ductCoated);
    cCyl.seg([rx, roof + 1.2, zC], [rx, roof + 3.2, zC], 0.28, C.ductCoated);
    cCyl.trs([rx, roof + 3.35, zC], null, [0.4, 0.22, 0.4], '#C8C3B8');
    cBox.box(rx, roof + 0.2, zC, 0.9, 0.14, 0.8, C.ductCoated);
  }

  // FM PVC: 외곽·샤프트 배기, 원형 + 플랜지
  const pvcRun = (pts, rad) => {
    for (let i = 0; i < pts.length - 1; i++) {
      pCyl.seg(pts[i], pts[i + 1], rad, C.ductPvc);
      const a = pts[i], b = pts[i + 1];
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      const len = Math.hypot(dx, dy, dz);
      const n = Math.max(1, Math.floor(len / 2.4));
      for (let k = 0; k <= n; k++) {
        const t = n === 0 ? 0.5 : k / n;
        if (t < 0.02 || t > 0.98) continue;
        const px = a[0] + dx * t, py = a[1] + dy * t, pz = a[2] + dz * t;
        const L = len || 1;
        pCyl.member([px - dx * 0.03 / L, py - dy * 0.03 / L, pz - dz * 0.03 / L], [px + dx * 0.03 / L, py + dy * 0.03 / L, pz + dz * 0.03 / L], rad * 1.55, rad * 1.55, C.ductPvcFlange);
      }
    }
  };
  const zP = 8.2, rP = 0.22;
  for (let ti = 1; ti <= 6; ti++) {
    const slab = levels[ti + 1] ? levels[ti + 1] - 0.14 : roof;
    const y = slab - 0.95;
    pvcRun([[x0 + 2, y, zP], [x1 - 8, y, zP]], rP);
    for (let x = x0 + 4; x < x1 - 10; x += 8) hanger(x, slab, y + rP, zP, rP * 2, rP * 2);
  }
  for (const rx of [-18.0, -7.0, 8.0]) {
    pvcRun([[rx, 1.4, zP], [rx, roof + 1.4, zP]], 0.25);
    for (const Lv of levels.slice(1, 7)) pCyl.member([rx, Lv - 0.06, zP], [rx, Lv + 0.06, zP], 0.38, 0.38, C.ductPvcFlange);
  }
  // 지붕 헤더 + 스크러버
  pvcRun([[-18, roof + 1.4, zP], [-18, roof + 1.4, 12.4], [8, roof + 1.4, 12.4]], 0.25);
  pCyl.trs([-18, roof + 2.3, 12.4], null, [0.85, 1.6, 0.85], C.ductPvc);
  pCyl.trs([-18, roof + 3.2, 12.4], null, [0.55, 0.3, 0.55], C.ductPvcFlange);
  misc.box(-18, roof + 0.25, 12.4, 2.2, 0.5, 1.8, '#8A9198');

  layers.add('duct', gBox.build({ cast: true }));
  layers.add('duct', gCyl.build());
  layers.add('duct', cBox.build({ cast: true }));
  layers.add('duct', cCyl.build());
  layers.add('duct', pCyl.build());
  layers.add('duct', misc.build());
}

/* ───────────── 유틸리티 공종: 초순수 · 폐수 · PCW · BULK GAS · S-GAS · 케미컬 ───────────── */
const UTIL_KEYS = ['upw', 'waste', 'pcw', 'bulk', 'sgas', 'chem'];

function utilPack(layers, key) {
  const mat = layers.material(key, {
    color: 0xffffff, emissive: 0x000000, roughness: 0.42, metalness: 0.4, envMapIntensity: 0.75,
  });
  return { key, mat, cyl: new Batch(GEO.cylLo, mat), box: new Batch(GEO.box, mat) };
}
function utilFinish(layers, pack) {
  layers.add(pack.key, pack.cyl.build({ cast: true }));
  layers.add(pack.key, pack.box.build({ cast: true }));
  if (pack.pipe) layers.add(pack.key, pack.pipe.build({ cast: false }));
}

/** 가스 배관 라인별 색 — 결정적 시드로 로드마다 동일, 인접 라인은 다른 색 */
const GAS_PALETTE = [
  '#E8A317', '#6C3FCF', '#C23A8A', '#1AA6A0', '#3F5BD6',
  '#E07A14', '#8E3A9C', '#C9A227', '#A33B6B', '#D4532A',
  '#5C6BC0', '#00897B', '#C45C2A', '#7B4B9A', '#2E7D9A',
];
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gasPicker(trade) {
  let n = 0, last = -1;
  const nCol = GAS_PALETTE.length;
  return () => {
    let seed = 0x9E3779B9;
    for (let i = 0; i < trade.length; i++) seed = (Math.imul(seed, 0x85EBCA6B) ^ trade.charCodeAt(i)) >>> 0;
    seed = (seed ^ Math.imul(n + 1, 0xC2B2AE35)) >>> 0;
    n += 1;
    const rng = mulberry32(seed);
    let idx = Math.floor(rng() * nCol);
    if (idx === last) idx = (idx + 1 + Math.floor(rng() * (nCol - 1))) % nCol;
    last = idx;
    return GAS_PALETTE[idx];
  };
}

function upwPipeMat(layers) {
  return layers.material('upw', {
    color: 0x8FD6E4,
    roughness: 0.08,
    metalness: 0.12,
    transmission: 0.42,
    thickness: 0.35,
    ior: 1.38,
    attenuationColor: 0x6EC8D8,
    attenuationDistance: 1.1,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    envMapIntensity: 1.3,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    emissive: 0x163844,
    emissiveIntensity: 0.18,
  }, THREE.MeshPhysicalMaterial, { ao: false });
}
/** 본관 도장색 + (옵션) 이중관 재킷 슬리브(동일 계열, 약간 굵게) */
function jacketed(cyl, a, b, r, color, jacket = false) {
  cyl.seg(a, b, r, color);
  if (!jacket) return;
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.5) return;
  const step = 1.15, sleeve = 0.28, n = Math.floor(len / step);
  for (let i = 0; i <= n; i++) {
    const t = ((i + 0.5) * step) / len, hw = (sleeve * 0.5) / len;
    if (t - hw < 0.03 || t + hw > 0.97) continue;
    cyl.seg(
      [a[0] + dx * (t - hw), a[1] + dy * (t - hw), a[2] + dz * (t - hw)],
      [a[0] + dx * (t + hw), a[1] + dy * (t + hw), a[2] + dz * (t + hw)],
      r * 1.55, color,
    );
  }
}
function runLine(cyl, pts, r, color, jacket = false) {
  for (let i = 0; i < pts.length - 1; i++) jacketed(cyl, pts[i], pts[i + 1], r, color, jacket);
}

export function buildUtilities(layers) {
  const { levels, L } = dims();
  const x0 = -L / 2 + 1.2, x1 = L / 2 - 1.2;
  const stripe = {
    upw: C.upw, waste: C.waste, pcw: C.pcw,
    bulk: C.bulkGas, sgas: C.sGas, chem: C.chemical,
  };

  /* ── 초순수 (UPW): EP 이중관 + 정제 스키드 ── */
  {
    const U = utilPack(layers, 'upw');
    U.pipe = new Batch(GEO.cylLo, upwPipeMat(layers));
    const pipe = U.pipe;
    const z = 10.85, r = 0.09, skidX = 30.2, skidZ = 10.85;
    U.box.box(skidX, 0.1, skidZ, 5.6, 0.2, 3.2, '#6E757D');
    for (let i = 0; i < 4; i++) {
      const x = skidX - 1.8 + i * 1.05;
      U.cyl.trs([x, 1.35, skidZ - 0.7], null, [0.32, 2.2, 0.32], C.sus);
      U.cyl.trs([x, 2.5, skidZ - 0.7], null, [0.34, 0.12, 0.34], C.susBright);
      jacketed(pipe, [x, 2.5, skidZ - 0.7], [x, 2.9, skidZ - 0.7], 0.06, stripe.upw, true);
    }
    for (let i = 0; i < 3; i++) {
      const x = skidX - 1.1 + i * 0.7;
      U.cyl.trs([x, 1.1, skidZ + 0.85], null, [0.16, 1.8, 0.16], C.sus);
    }
    U.box.box(skidX + 2.0, 1.15, skidZ + 0.9, 0.7, 1.9, 0.45, '#4A5560');
    U.cyl.member([skidX + 0.4, 0.85, skidZ + 0.2], [skidX + 1.6, 0.85, skidZ + 0.2], 0.18, 0.18, C.sus); // UV
    runLine(pipe, [[skidX - 1.8, 2.9, skidZ - 0.7], [skidX - 1.8, 2.9, z], [x0 + 0.4, 2.9, z]], r, stripe.upw, true);
    for (let ti = 1; ti <= 6; ti++) {
      const y = levels[ti] + 3.25;
      runLine(pipe, [[x0 + 0.4, y, z], [x1 - 2, y, z]], r, stripe.upw, true);
      for (const x of [-26, -8, 6, 22]) runLine(pipe, [[x, y, z], [x, y, z - 1.6], [x, levels[ti] + 1.6, z - 1.6]], 0.06, stripe.upw, true);
    }
    runLine(pipe, [[x0 + 0.4, 2.9, z], [x0 + 0.4, levels[6] + 3.25, z]], r, stripe.upw, true);
    runLine(pipe, [[skidX, 2.9, z], [skidX, levels[6] + 3.25, z]], r, stripe.upw, true);
    utilFinish(layers, U);
  }

  /* ── 폐수: 드레인 · 입상 오수관 · 처리조 ── */
  {
    const U = utilPack(layers, 'waste');
    const z = 13.25, tx = -31.0, tz = 13.0;
    U.box.box(tx, 0.12, tz, 5.2, 0.24, 3.4, '#7A8188');
    U.box.box(tx, 1.15, tz, 4.4, 1.8, 2.6, C.susDark);           // 처리조
    U.box.box(tx, 2.08, tz, 4.5, 0.08, 2.7, C.sus);               // 림
    U.box.box(tx, 1.15, tz, 0.06, 1.7, 2.4, C.sus);               // 배플
    U.cyl.seg([tx + 0.8, 0.3, tz], [tx + 0.8, 2.5, tz], 0.05, C.sus); // 믹서
    U.cyl.trs([tx + 0.8, 0.7, tz], null, [0.28, 0.06, 0.28], C.susDark);
    U.box.box(tx + 3.2, 0.85, tz, 1.3, 1.4, 1.6, C.sus);          // 슬러지조
    // 저위 드레인 헤더 (약간 구배)
    runLine(U.cyl, [[30, 0.72, z], [tx + 2.2, 0.42, z], [tx + 2.2, 0.42, tz + 0.6]], 0.11, stripe.waste);
    for (const x of [-24, -10, 4, 18]) {
      U.box.box(x, 0.08, z, 0.45, 0.08, 0.45, '#5C636A');         // 플로어 드레인
      runLine(U.cyl, [[x, 0.12, z], [x, 0.55, z]], 0.07, stripe.waste);
      runLine(U.cyl, [[x, 0.2, z], [x, levels[5] + 0.6, z]], 0.1, stripe.waste); // 입상
      for (let ti = 1; ti <= 5; ti++) {
        const y = levels[ti] + 0.35;
        runLine(U.cyl, [[x - 3.5, y, z], [x + 3.5, y, z]], 0.07, stripe.waste);
      }
    }
    utilFinish(layers, U);
  }

  /* ── PCW: 대구경 루프 + 열교환기 스키드 ── */
  {
    const U = utilPack(layers, 'pcw');
    const z = 11.2, r = 0.24, hx = 4.0, hz = 11.2;
    U.box.box(hx, 0.12, hz, 7.2, 0.24, 3.0, '#6E757D');
    for (const s of [-2.0, 0, 2.0]) {
      U.cyl.member([hx + s - 1.15, 1.15, hz], [hx + s + 1.15, 1.15, hz], 0.48, 0.48, C.sus);
      U.cyl.trs([hx + s - 1.15, 1.15, hz], null, [0.22, 0.5, 0.5], C.susBright);
      U.cyl.trs([hx + s + 1.15, 1.15, hz], null, [0.22, 0.5, 0.5], C.susBright);
      U.box.box(hx + s, 0.35, hz, 0.18, 0.5, 0.8, C.support);
    }
    for (const s of [-1, 1]) U.cyl.member([hx + s * 1.6 - 0.35, 0.55, hz - 0.9], [hx + s * 1.6 + 0.35, 0.55, hz - 0.9], 0.28, 0.28, C.pump);
    runLine(U.cyl, [[hx, 1.55, hz], [hx, 1.55, z], [20.5, 1.55, z]], r, stripe.pcw);
    runLine(U.cyl, [[hx - 2, 0.9, hz], [hx - 2, 0.9, z], [-30.5, 0.9, z]], r * 0.85, stripe.pcw);
    for (let ti = 1; ti <= 6; ti++) {
      const y = levels[ti] + 2.35;
      runLine(U.cyl, [[-30.5, y, z], [20.5, y, z]], r, stripe.pcw);
      if (ti % 2 === 0) runLine(U.cyl, [[8, y, z], [8, y, z - 2.2], [8, levels[ti] + 1.1, z - 2.2]], 0.12, stripe.pcw);
    }
    runLine(U.cyl, [[20.5, 1.55, z], [20.5, levels[6] + 2.35, z]], r, stripe.pcw);
    runLine(U.cyl, [[-30.5, 0.9, z], [-30.5, levels[6] + 2.35, z]], r * 0.85, stripe.pcw);
    utilFinish(layers, U);
  }

  /* ── BULK GAS: 야외 저장조 + 기화기 + 주배관 ── */
  {
    const U = utilPack(layers, 'bulk');
    const pick = gasPicker('bulk');
    const gx = -38.0;
    for (const [i, gz] of [-4.2, 1.0, 6.2].entries()) {
      U.box.box(gx, 0.1, gz, 3.2, 0.2, 7.2, '#7A8188');
      U.cyl.member([gx, 1.35, gz - 2.3], [gx, 1.35, gz + 2.3], 1.05, 1.05, C.sus); // 불릿
      U.cyl.trs([gx, 1.35, gz - 2.3], null, [1.05, 0.5, 1.05], C.sus);
      U.cyl.trs([gx, 1.35, gz + 2.3], null, [1.05, 0.5, 1.05], C.sus);
      for (const s of [-1.3, 1.3]) U.box.box(gx, 0.45, gz + s, 1.5, 0.7, 0.28, C.support);
      jacketed(U.cyl, [gx, 2.4, gz], [gx + 2.2, 2.4, gz], 0.1, pick());
    }
    // 기화기
    U.box.box(gx + 3.4, 0.1, 1.0, 2.0, 0.2, 3.6, '#6E757D');
    for (let k = 0; k < 5; k++) U.box.box(gx + 3.4, 1.5, -0.4 + k * 0.7, 0.12, 2.6, 0.5, C.sus);
    runLine(U.cyl, [[gx + 2.2, 2.4, -4.2], [gx + 2.2, 2.4, 6.2], [gx + 3.4, 2.4, 6.2], [gx + 3.4, 2.8, 1.0]], 0.12, pick());
    // 건물 인입 주배관
    runLine(U.cyl, [[gx + 3.4, 2.8, 1.0], [-34.2, 2.8, 1.0], [-34.2, 2.8, -13.55], [24, 2.8, -13.55]], 0.14, pick());
    for (let ti = 1; ti <= 5; ti++) {
      const y = levels[ti] + 3.55;
      runLine(U.cyl, [[-34.2, y, -13.55], [18, y, -13.55]], 0.1, pick());
    }
    runLine(U.cyl, [[-34.2, 2.8, -13.55], [-34.2, levels[5] + 3.55, -13.55]], 0.14, pick());
    utilFinish(layers, U);
  }

  /* ── S-GAS: 소구경 튜브 + 가스 캐비닛 ── */
  {
    const U = utilPack(layers, 'sgas');
    const pick = gasPicker('sgas');
    const z = -13.45, y0 = levels[2], n = 10;
    for (let i = 0; i < n; i++) {
      const x = -8.5 + i * 1.15;
      U.box.box(x, y0 + 1.1, z, 0.95, 2.2, 0.55, '#4A5560');
      U.box.box(x, y0 + 1.15, z + 0.28, 0.72, 1.7, 0.04, '#1A1D22');
      for (const s of [-0.16, 0.16]) U.cyl.trs([x + s, y0 + 0.85, z], null, [0.12, 1.5, 0.12], C.susBright); // 실린더
      U.cyl.seg([x, y0 + 2.22, z], [x, y0 + 2.55, z], 0.08, C.sus); // 배기 칼라
      jacketed(U.cyl, [x, y0 + 2.05, z], [x, y0 + 2.7, z], 0.03, pick());
    }
    const yT = y0 + 2.7;
    runLine(U.cyl, [[-8.5, yT, z], [8.5, yT, z], [8.5, yT, z + 2.4]], 0.035, pick());
    runLine(U.cyl, [[-8.5, yT, z], [-8.5, levels[5] + 2.2, z], [8.5, levels[5] + 2.2, z]], 0.035, pick());
    for (const x of [-6, 0, 6]) runLine(U.cyl, [[x, yT, z], [x, y0 + 0.6, z + 1.8]], 0.028, pick());
    utilFinish(layers, U);
  }

  /* ── 케미컬: 이중관 + CCSS 캐비닛 · 토트 ── */
  {
    const U = utilPack(layers, 'chem');
    const pick = gasPicker('chem');
    const cx = 18.0, cz = 13.2;
    U.box.box(cx, 0.1, cz, 6.4, 0.2, 3.4, '#6E757D');
    for (const s of [-1.6, 0.0]) {
      U.box.box(cx + s, 1.3, cz - 0.5, 1.2, 2.4, 0.8, '#C9A227'); // CCSS 캐비닛
      U.box.box(cx + s, 1.45, cz - 0.12, 0.9, 1.6, 0.04, '#3A3020');
    }
    U.box.box(cx + 2.0, 0.22, cz + 0.7, 2.6, 0.28, 1.6, '#8A9198'); // 방유턱
    for (const s of [-0.6, 0.6]) U.box.box(cx + 2.0 + s, 0.85, cz + 0.7, 0.9, 1.0, 1.1, '#D8DDE2'); // IBC
    U.cyl.trs([cx - 2.6, 1.2, cz + 0.8], null, [0.45, 2.0, 0.45], C.sus); // 데이 탱크
    runLine(U.cyl, [[cx - 1.6, 2.4, cz - 0.5], [cx - 1.6, 2.4, cz], [cx - 1.6, 2.4, 13.0], [-28, 2.4, 13.0]], 0.08, pick(), true);
    for (let ti = 1; ti <= 5; ti++) {
      const y = levels[ti] + 1.7;
      runLine(U.cyl, [[-28, y, 13.0], [20, y, 13.0]], 0.07, pick(), true);
      for (const x of [-20, -2, 14]) runLine(U.cyl, [[x, y, 13.0], [x, y, -2.5], [x, levels[ti] + 1.2, -2.5]], 0.055, pick(), true);
    }
    runLine(U.cyl, [[-28, 2.4, 13.0], [-28, levels[5] + 1.7, 13.0]], 0.08, pick(), true);
    utilFinish(layers, U);
  }
}
