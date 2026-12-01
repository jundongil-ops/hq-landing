/**
 * systems.js — 공종별 설비 (전기·소방·제어·외조기/HVAC·배관·시스템실링·DCC), 검사용 메인 배관 디테일,
 *              기계실 탱크, 작업자, 유체 흐름(셰이더 튜브 + 인스턴스 파티클)
 * 반복 요소는 모두 Batch(InstancedMesh)로 묶어 드로우콜을 최소화합니다.
 * 좌표 구역(Z): [-14.6,-10.4] 외곽 / [-9.4,-5.6] 상부층 배관 밴드·하부층 통로 / [-4.4,-0.6] 공정 설비 /
 *              [0.6,4.4] 배관 밴드 A / [5.6,9.4] 배관 밴드 B / [10.4,14.6] 외곽
 */
import * as THREE from 'three';
import { BUILDING as B, QUALITY } from './config.js';
import { Batch, GEO, pipeRun } from './lib.js';
import { dims } from './building.js';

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
  const mat = layers.material('fire', { color: 0xffffff, emissive: 0x000000, roughness: 0.45, metalness: 0.2 });
  const pipes = new Batch(GEO.cylLo, mat), heads = new Batch(GEO.cylLo, mat), boxes = new Batch(GEO.box, mat);
  const W = zs[zs.length - 1] - zs[0];
  for (const Lv of levels.slice(1)) {
    const y = Lv - 0.75;
    for (const zm of [-7.5, 7.5]) pipes.seg([x0 + 0.6, y, zm], [x1 - 0.6, y, zm], 0.1, C.fire);
    for (let i = 0; i < xs.length - 1; i++) {
      const x = (xs[i] + xs[i + 1]) / 2;
      pipes.seg([x, y, zs[0] + 0.6], [x, y, zs[zs.length - 1] - 0.6], 0.045, C.fire);
      for (let z = zs[0] + 1.25; z < zs[0] + W; z += 2.5) {
        heads.trs([x, y - 0.12, z], null, [0.025, 0.18, 0.025], '#E8C25A');
        heads.trs([x, y - 0.21, z], null, [0.05, 0.015, 0.05], '#C9A23E');
      }
    }
  }
  const rx = x0 + 0.6, rz = zs[0] + 0.6;
  pipes.seg([rx, 0, rz], [rx, roof - 0.6, rz], 0.13, C.fire);
  for (const Lv of levels.slice(1)) pipes.seg([rx, Lv - 0.75, rz], [rx, Lv - 0.75, -7.5], 0.1, C.fire);
  for (const x of [-30, -15, 0, 15, 30]) for (const Lv of levels.slice(0, 5)) boxes.box(x + 1.0, Lv + 1.2, zs[0] + 0.38, 0.75, 0.95, 0.22, C.fire);
  // 소방 펌프 스키드
  const fz = 12.5;
  boxes.box(12, 0.12, fz, 3.2, 0.24, 1.6, '#6E757D');
  for (const dx of [-0.8, 0.8]) {
    pipes.member([12 + dx - 0.45, 0.65, fz], [12 + dx + 0.45, 0.65, fz], 0.32, 0.32, C.fire);
    pipes.seg([12 + dx, 0.65, fz], [12 + dx, 1.8, fz], 0.1, C.fire);
  }
  pipes.seg([11.2, 1.8, fz], [12.8, 1.8, fz], 0.12, C.fire);
  pipes.seg([12, 1.8, fz], [12, levels[1] - 0.75, fz], 0.12, C.fire);
  pipes.seg([12, levels[1] - 0.75, fz], [12, levels[1] - 0.75, 7.5], 0.12, C.fire);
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
  const rails = new Batch(GEO.box, mat), rungs = new Batch(GEO.box, mat), boxes = new Batch(GEO.box, mat), cyl = new Batch(GEO.cylLo, mat), leds = new Batch(GEO.box, lights);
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
  layers.add('control', rails.build({ cast: true }));
  layers.add('control', rungs.build());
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
  const yA = levels[5] - 1.55, yB = levels[4] - 1.45, yC = levels[6] - 1.5;
  const dx0 = x0 + 5, dx1 = 19;
  boxes.box((dx0 + dx1) / 2, yA, -1.5, dx1 - dx0, 1.0, 1.4, C.duct);
  boxes.box((dx0 + dx1) / 2, yB, 0.9, dx1 - dx0, 0.9, 1.2, C.duct);
  boxes.box((dx0 + dx1) / 2, yC, -2.0, dx1 - dx0, 1.1, 1.6, C.duct);
  for (const x of [-27.5, -17.5, -7.5, 2.5]) {
    boxes.box(x, yA - 0.05, -5.6, 0.9, 0.7, 7.6, C.duct);
    boxes.box(x, yA - 0.05, 3.2, 0.9, 0.7, 8.0, C.duct);
    boxes.box(x + 2.5, yB, -4.2, 0.8, 0.6, 9.4, C.duct);
    boxes.box(x - 2.5, yC - 0.05, -7.0, 1.0, 0.8, 9.6, C.duct);
    for (const z of [-8.5, -4.5, 4.5]) boxes.box(x, yA - 0.42, z, 0.7, 0.06, 0.7, '#DDE1E5');
  }
  for (const x of [-17.5, 17.5]) {
    boxes.box(x, (yB + roof + 1.2) / 2, -1.5, 1.4, roof + 1.2 - yB, 1.2, C.duct);
    boxes.box(x, roof + 1.0, -2.6, 1.2, 0.9, 1.6, C.duct);
  }
  for (const x of [-12.5, 12.5]) {
    boxes.box(x, (yB + roof + 1.2) / 2, -3.0, 1.1, roof + 1.2 - yB, 1.0, C.duct);
    boxes.box(x, roof + 1.0, -3.4, 1.0, 0.8, 0.4, C.duct);
  }
  layers.add('hvac', boxes.build({ cast: true }));
  layers.add('hvac', fans.build());
}

/* ───────────── 배관 (Piping) — 다단 배관 랙 ───────────── */
export function buildPiping(layers) {
  const { xs, levels, roof, L } = dims();
  const x0 = -L / 2, x1 = L / 2;
  const mat = layers.material('piping', { color: 0xffffff, emissive: 0x000000, roughness: 0.38, metalness: 0.25 });
  const pipes = new Batch(GEO.cyl, mat), joints = new Batch(GEO.sphere, mat), boxes = new Batch(GEO.box, mat);
  const wheels = new Batch(GEO.torus, mat), fl = new Batch(GEO.cyl, mat);
  const tiers = levels.length - 2; // 중간층 수
  const zA = [0.85, 1.5, 2.15, 2.8, 3.45, 4.1];
  const zB = [5.85, 6.5, 7.15, 7.8, 8.45, 9.1];
  const zC = [-9.1, -8.45, -7.8, -7.15, -6.5, -5.85];
  const hx0 = x0 + 1.2, hx1 = x1 - 1.2;
  const valve = (p, axis, r, color = '#C62828') => {
    // 플랜지형 게이트 밸브: 바디 + 플랜지 2 + 스템 + 핸들휠
    joints.trs(p, null, [r * 1.5, r * 1.5, r * 1.5], '#5F6B76');
    const d = r * 1.5;
    const a = axis === 'x' ? [1, 0, 0] : axis === 'z' ? [0, 0, 1] : [0, 1, 0];
    for (const s of [-1, 1]) fl.member([p[0] + a[0] * s * d, p[1] + a[1] * s * d, p[2] + a[2] * s * d], [p[0] + a[0] * s * (d + 0.05), p[1] + a[1] * s * (d + 0.05), p[2] + a[2] * s * (d + 0.05)], r * 1.65, r * 1.65, '#6E7A85');
    const up = axis === 'y' ? [0, 0, -1] : [0, 1, 0];
    const top = [p[0] + up[0] * (r * 1.5 + 0.35), p[1] + up[1] * (r * 1.5 + 0.35), p[2] + up[2] * (r * 1.5 + 0.35)];
    pipes.seg(p, top, 0.025, '#9AA4AE');
    if (axis !== 'y') wheels.trs(top, null, [r * 1.4 + 0.08, r * 1.4 + 0.08, r * 1.4 + 0.08], color);
    else wheels.trs(top, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), [r + 0.12, r + 0.12, r + 0.12], color);
  };
  const header = (y, z, r, color, idx) => {
    pipes.seg([hx0, y, z], [hx1, y, z], r, color);
    for (let x = hx0 + 6 + (idx % 3) * 2; x < hx1 - 2; x += 10) {
      for (const s of [-1, 1]) fl.member([x + s * 0.04, y, z], [x + s * 0.12, y, z], r * 1.55, r * 1.55, color);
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
      pipeRun(pipes, joints, [[xa - end * 0.2, ya, z], [xr, ya, z], [xr, yb, z], [xa - end * 0.2, yb, z]], r, c);
    });
  }
  // 중간 입상관 (밴드 A ↔ B 사이, 다층 관통)
  for (const x of [-27.6, -2.6, 28.4]) {
    pipeRun(pipes, joints, [[x, bandY(1), zA[5]], [x, bandY(1) + 0.9, zA[5]], [x, bandY(1) + 0.9, 5.0 + 0.0], [x, bandY(4) + 0.9, 5.0], [x, bandY(4) + 0.9, zB[0]], [x, bandY(4), zB[0]]], 0.16, P.purple);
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
        joints.trs([x + 1.6, Lv + 0.95, -2.5], null, [0.3, 0.5, 0.5], '#2E75B6');
        for (const s of [-1, 1]) boxes.box(x + s * 1.0, Lv + 0.25, -2.5, 0.2, 0.5, 0.9, C.support);
      } else if (type === 1) { // 수직 용기
        pipes.trs([x, Lv + 1.3, -2.5], null, [0.7, 2.1, 0.7], C.vessel);
        joints.trs([x, Lv + 2.35, -2.5], null, [0.7, 0.28, 0.7], C.vessel);
        for (const [dx, dz] of [[0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]]) boxes.box(x + dx, Lv + 0.15, -2.5 + dz, 0.08, 0.3, 0.08, C.support);
      } else {                 // 펌프 스키드 2기
        boxes.box(x, Lv + 0.1, -2.5, 2.6, 0.2, 1.2, '#6E757D');
        for (const s of [-1, 1]) {
          pipes.member([x + s * 0.7 - 0.35, Lv + 0.5, -2.5], [x + s * 0.7 + 0.35, Lv + 0.5, -2.5], 0.26, 0.26, C.pump);
          joints.sphere([x + s * 0.7 - 0.4, Lv + 0.5, -2.5], 0.2, '#1976D2');
        }
      }
      // 분기관: 밴드 A 헤더 → 하향 → 공정 설비 (밸브 포함)
      const bx = x + 1.8, k = (n + ti) % 3, z0 = zA[k], r = 0.09 + 0.02 * k, c = PAL[(k + ti) % PAL.length];
      pipeRun(pipes, joints, [[bx, y, z0], [bx, Lv + 1.35, z0], [bx, Lv + 1.35, -1.9]], r, c);
      valve([bx, Lv + 1.35, -0.6], 'z', r, '#C62828');
    });
  }
  // 1층 펌프 스키드 (청색) + 하향 배관
  for (let i = 0; i < 6; i++) {
    const x = -31 + i * 4.2;
    boxes.box(x, 0.1, 7.5, 1.9, 0.2, 1.0, '#6E757D');
    pipes.member([x - 0.7, 0.55, 7.5], [x - 0.1, 0.55, 7.5], 0.33, 0.33, C.pump);
    pipes.member([x, 0.55, 7.5], [x + 0.85, 0.55, 7.5], 0.27, 0.27, '#1976D2');
    joints.sphere([x - 0.05, 0.55, 7.5], 0.12, '#90A4AE');
    const z = zB[i % 6], r = 0.14, c = PAL[(i + 3) % PAL.length];
    pipeRun(pipes, joints, [[x - 0.4, 0.9, 7.5], [x - 0.4, 1.6, 7.5], [x - 0.4, 1.6, z], [x - 0.4, bandY(1), z]], r, c);
    valve([x - 0.4, 3.4, z], 'y', r, '#FFC000');
  }
  // 1층 청색 저장 용기 4기 + 헤더
  for (const x of [1.2, 3.7, 6.3, 8.8]) {
    pipes.trs([x, 1.65, -7.5], null, [0.8, 2.3, 0.8], C.vessel);
    joints.trs([x, 2.8, -7.5], null, [0.8, 0.32, 0.8], C.vessel);
    joints.trs([x, 0.5, -7.5], null, [0.8, 0.32, 0.8], C.vessel);
    for (const [dx, dz] of [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) boxes.box(x + dx, 0.3, -7.5 + dz, 0.08, 0.6, 0.08, C.support);
    pipes.seg([x, 3.05, -7.5], [x, 3.5, -7.5], 0.1, P.orange);
  }
  pipeRun(pipes, joints, [[1.2, 3.5, -7.5], [11.5, 3.5, -7.5], [11.5, 3.5, zA[0]], [11.5, bandY(1), zA[0]]], 0.12, P.orange);
  // 지붕 대구경 배관 (청색·보라) + 서포트 + 하향 라인
  for (const [z, r, c] of [[-9.5, 0.45, P.blue], [-10.7, 0.38, P.purple], [9.5, 0.45, P.blue], [10.7, 0.38, P.purple]]) {
    pipes.seg([x0 + 0.5, roof + 0.95, z], [x1 - 0.5, roof + 0.95, z], r, c);
    for (let x = x0 + 8; x < x1 - 2; x += 15) for (const s of [-1, 1]) fl.member([x + s * 0.05, roof + 0.95, z], [x + s * 0.14, roof + 0.95, z], r * 1.45, r * 1.45, c);
  }
  for (let x = x0 + 2.5; x <= x1 - 2.5; x += 5) for (const z of [-10.1, 10.1]) boxes.box(x, roof + 0.3, z, 0.3, 0.6, 2.4, C.support);
  pipeRun(pipes, joints, [[x1 - 0.5, roof + 0.95, -9.5], [x1 + 1.1, roof + 0.95, -9.5], [x1 + 1.1, levels[3] + 2, -9.5]], 0.45, P.blue);
  pipeRun(pipes, joints, [[x0 + 0.5, roof + 0.95, 10.7], [x0 - 1.1, roof + 0.95, 10.7], [x0 - 1.1, levels[2] + 2, 10.7]], 0.38, P.purple);
  pipeRun(pipes, joints, [[x1 - 0.5, roof + 0.95, 9.5], [x1 + 1.1, roof + 0.95, 9.5], [x1 + 1.1, bandY(6), 9.5], [x1 - 1.0, bandY(6), 9.5]], 0.3, P.blue);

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
  const paint = layers.material('mainPipe', { color: C.mainPipe, side: THREE.DoubleSide, emissive: 0x000000, roughness: 0.3, metalness: 0.2 });
  const steel = layers.material('mainPipe', { color: 0xffffff, emissive: 0x000000, roughness: 0.35, metalness: 0.65 });
  const group = new THREE.Group();
  const toX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2);
  const cylX = (rt, rb, len, x, seg = 40, open = false, mat = paint) => {
    const g = new THREE.CylinderGeometry(rt, rb, len, seg, 1, open);
    const m = new THREE.Mesh(g, mat);
    m.quaternion.copy(toX); m.position.set(x, y, zc);
    m.castShadow = true; m.userData.caster = true;
    group.add(m); return m;
  };
  // 메인 런 (-X 끝은 개방 → 카메라가 배관 내부로 진입)
  const len1 = M.x1 - M.x0;
  cylX(r, r, len1, (M.x0 + M.x1) / 2, 40, true);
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
  const rfMat = layers.material('mainPipe', { color: '#7FA9CF', emissive: 0x000000 });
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
  for (let x = M.x0 + 6; x < M.x1 - 1; x += B.supportSpacing) {
    if (Math.abs(x - fx) < 1 || Math.abs(x - wx) < 1) continue;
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
  group.add(sup.build({ cast: true }));
  group.add(sI.build({ cast: true }));
  group.add(sCyl.build());
  layers.add('mainPipe', group);

  return {
    anchors: {
      flange: new THREE.Vector3(fx, y + flangeR, zc - 0.05),
      gasket: new THREE.Vector3(fx, y + rfR * 0.6, zc - rfR * 0.8),
      bolt: new THREE.Vector3(fx + half + 0.02, y - boltR * 0.7, zc - boltR * 0.7),
      weld: new THREE.Vector3(wx, y + r * 0.55, zc - r * 0.85),
      support: new THREE.Vector3(B.supportX, beamTop + 0.02, zc - 0.15),
      shoe: new THREE.Vector3(B.supportX, padTop + 0.05, zc - 0.02),
      base: new THREE.Vector3(B.supportX, 0.04, zc - 0.21),
      line1: [-12.5, -20, -4.8, 5, -28, 13].map((x) => new THREE.Vector3(x, y + r + 0.02, zc)),
    },
  };
}

/* ───────────── 기계실 탱크 ───────────── */
export function buildTank(layers) {
  const T = B.tank;
  const shellMat = layers.material('tank', { color: C.tank, emissive: 0x000000, roughness: 0.3, metalness: 0.15 });
  const misc = layers.material('tank', { color: 0xffffff, emissive: 0x000000 });
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(T.r, T.r, T.h, 40, 1), shellMat);
  shell.position.set(T.x, 0.35 + T.h / 2, T.z); shell.castShadow = true; shell.userData.caster = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(T.r, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), shellMat);
  head.scale.y = 0.3; head.position.set(T.x, 0.35 + T.h, T.z);
  g.add(shell, head);
  const b = new Batch(GEO.box, misc), c = new Batch(GEO.cylLo, misc);
  c.trs([T.x, 0.18, T.z], null, [T.r + 0.1, 0.36, T.r + 0.1], '#7E858D');          // 스커트
  c.trs([T.x, 0.35 + T.h + T.r * 0.3 + 0.1, T.z], null, [0.3, 0.2, 0.3], '#B0BEC5'); // 맨홀
  for (const s of [-1, 1]) b.box(T.x + T.r + 0.06, 0.35 + T.h / 2 + 0.3, T.z + s * 0.2, 0.04, T.h + 0.9, 0.04, '#FFC000'); // 사다리
  for (let yy = 0.6; yy < T.h + 0.6; yy += 0.3) b.box(T.x + T.r + 0.06, yy, T.z, 0.03, 0.03, 0.4, '#FFC000');
  g.add(b.build(), c.build());
  layers.add('tank', g);

  // 충수 레벨 (fill) — 유체 연출과 연동
  const fillMat = new THREE.MeshLambertMaterial({ color: C.fluid, emissive: new THREE.Color(C.fluid).multiplyScalar(0.45), transparent: true, opacity: 0.85, depthWrite: false });
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(T.r - 0.06, T.r - 0.06, 1, 40, 1), fillMat);
  fill.position.set(T.x, 0.4, T.z); fill.renderOrder = 6; fill.visible = false;
  layers.scene.add(fill);
  // 글로우 스프라이트
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const gx = cv.getContext('2d'); const rg = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(120,230,255,0.9)'); rg.addColorStop(0.4, 'rgba(60,190,255,0.35)'); rg.addColorStop(1, 'rgba(60,190,255,0)');
  gx.fillStyle = rg; gx.fillRect(0, 0, 128, 128);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  glow.scale.set(9, 9, 1); glow.position.set(T.x, 0.35 + T.h / 2, T.z); glow.renderOrder = 7; glow.visible = false;
  layers.scene.add(glow);
  return {
    shellMat,
    setFill(level, glowAmt) {
      fill.visible = level > 0.005;
      fill.scale.y = Math.max(0.001, level * (T.h - 0.1));
      fill.position.y = 0.4 + fill.scale.y / 2;
      glow.visible = glowAmt > 0.01;
      glow.material.opacity = glowAmt;
    },
  };
}

/* ───────────── 작업자 (Low-poly) ───────────── */
export function buildWorkers(layers) {
  const mat = layers.material('workers', { color: 0xffffff, emissive: 0x000000 });
  const box = new Batch(GEO.box, mat), sph = new Batch(GEO.sphere, mat);
  const W = C.worker;
  const base = new THREE.Matrix4(), part = new THREE.Matrix4(), q = new THREE.Quaternion();
  const put = (batch, pos, scl, color) => {
    part.compose(new THREE.Vector3(...pos), q.identity(), new THREE.Vector3(...scl));
    batch.push(base.clone().multiply(part), color);
  };
  const workers = [[-6.0, 4.0, Math.PI], [-2.0, 4.1, Math.PI + 0.4], [1.6, 3.9, Math.PI - 0.3], [-12, -1.6, Math.PI / 2], [4.5, 0.6, -Math.PI / 2], [9.5, -2.4, 0.6]];
  for (const [x, z, ry] of workers) {
    base.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
    put(box, [-0.1, 0.43, 0], [0.16, 0.86, 0.18], W.pants);
    put(box, [0.1, 0.43, 0], [0.16, 0.86, 0.18], W.pants);
    put(box, [0, 1.17, 0], [0.44, 0.62, 0.26], W.vest);
    put(box, [0, 1.3, 0.131], [0.4, 0.05, 0.01], '#E8F0F2');   // 반사띠
    put(box, [-0.29, 1.15, 0.04], [0.12, 0.6, 0.14], W.vest);
    put(box, [0.29, 1.15, 0.04], [0.12, 0.6, 0.14], W.vest);
    put(sph, [0, 1.6, 0], [0.12, 0.13, 0.12], W.skin);
    put(sph, [0, 1.67, 0], [0.14, 0.09, 0.15], W.helmet);
  }
  layers.add('workers', box.build({ cast: true }));
  layers.add('workers', sph.build());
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
  const bars = new Batch(GEO.box, mat), bodies = new Batch(GEO.box, mat), panels = new Batch(GEO.box, mat), faces = new Batch(GEO.box, glowMat), leds = new Batch(GEO.box, lineMat);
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
  layers.add('ceiling', bars.build());
  layers.add('ceiling', bodies.build({ cast: true }));
  layers.add('ceiling', panels.build());
  layers.add('ceiling', faces.build());
  layers.add('ceiling', leds.build());
}

/* ───────────── DCC (Dry Cooling Coil) — 천장 하부 리턴 구간 코일 뱅크 + 냉수 헤더 ───────────── */
export function buildDCC(layers) {
  const { levels } = dims();
  const Z = B.cleanZone;
  const yb = levels[6] + 0.35, h = 2.5, w = 2.3, gap = 0.18;
  const mat = layers.material('dcc', { color: 0xffffff, emissive: 0x000000, roughness: 0.42, metalness: 0.55 });
  const box = new Batch(GEO.box, mat), fins = new Batch(GEO.box, mat), cyl = new Batch(GEO.cylLo, mat), pipes = new Batch(GEO.cyl, mat), balls = new Batch(GEO.sphere, mat);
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
  layers.add('dcc', fins.build());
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
  g.beginPath(); g.moveTo(24, 80); g.lineTo(92, 26); g.lineTo(92, 134); g.closePath(); g.fill(); // 유동 방향 화살표 (→ 기계실)
  g.font = 'bold 74px Arial'; g.textBaseline = 'middle';
  g.fillText('LINE No.1', 116, 84);
  g.font = 'bold 54px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  g.fillText('1번 배관 · CWS DN600', 520, 86);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = layers.material('mainPipe', { color: 0xffffff, map: tex, side: THREE.FrontSide, opacity: 1 }, THREE.MeshBasicMaterial);
  const geo = new THREE.PlaneGeometry(1, 1);
  const b = new Batch(geo, mat);
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI); // -Z 를 향함
  const qTop = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI));
  for (const x of [-30, -20, -12.5, -4.8, 5, 13]) {
    b.trs([x, M.y, M.z - M.r - 0.004], q, [2.1, 0.33, 1], '#ffffff');
    b.trs([x, M.y + M.r + 0.004, M.z], qTop, [2.1, 0.33, 1], '#ffffff');
  }
  layers.add('mainPipe', b.build());
}

/* ───────────── 순환 펌프 (기계실, 탱크 옆) ───────────── */
export function buildPump(layers) {
  const L = B.loop, T = B.tank;
  const mat = layers.material('tank', { color: 0xffffff, emissive: 0x000000, roughness: 0.35, metalness: 0.45 });
  const cyl = new Batch(GEO.cyl, mat), box = new Batch(GEO.box, mat);
  const px = T.x, pz = L.pumpZ, py = 0.9;
  box.box(px - 0.7, 0.15, pz, 3.0, 0.3, 1.2, '#6E757D');                              // 베이스
  cyl.member([px - 0.42, py, pz], [px + 0.42, py, pz], 0.44, 0.44, '#1565C0');          // 펌프 케이싱
  cyl.member([px - 0.46, py, pz], [px - 0.66, py, pz], 0.2, 0.2, '#90A4AE');            // 커플링
  cyl.member([px - 0.7, py, pz], [px - 1.95, py, pz], 0.36, 0.36, '#2E3B47');           // 모터
  for (let k = 0; k < 6; k++) box.box(px - 0.85 - k * 0.2, py, pz, 0.04, 0.82, 0.82, '#3D4A56'); // 모터 냉각핀
  cyl.seg([px, py, T.z + T.r - 0.1], [px, py, pz - 0.3], 0.2, '#2E75B6');               // 흡입 (탱크 → 펌프)
  cyl.seg([px + 0.42, py, pz], [L.riserX, py, pz], 0.2, '#2E75B6');                     // 토출 → 공급 입상관
  cyl.seg([L.riserX, py, pz], [L.riserX, B.levels[6] + 2.0, pz], 0.2, '#2E75B6');       // 공급 입상관
  for (const y of B.levels.slice(1, 7)) box.box(L.riserX, y + 0.1, pz, 0.7, 0.12, 0.7, C.support); // 층별 고정 서포트
  const ball = new Batch(GEO.sphere, mat);
  ball.sphere([L.riserX, py, pz], 0.22, '#2E75B6');
  layers.add('tank', ball.build());
  layers.add('tank', cyl.build({ cast: true }));
  layers.add('tank', box.build({ cast: true }));
}
