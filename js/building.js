/**
 * building.js — 지반(블루프린트), 철골 구조, 데크, 지붕, 측면 설비실(인클로저)
 * 모든 치수·색상은 config.js 의 BUILDING 값에서 파생됩니다.
 */
import * as THREE from 'three';
import { BUILDING as B } from './config.js?v=20261201d';
import { Batch, GEO } from './lib.js?v=20261201d';

export function dims() {
  const L = B.bayX * B.baysX, W = B.bayZ * B.baysZ;
  const xs = Array.from({ length: B.baysX + 1 }, (_, i) => -L / 2 + i * B.bayX);
  const zs = Array.from({ length: B.baysZ + 1 }, (_, j) => -W / 2 + j * B.bayZ);
  const roof = B.levels[B.levels.length - 1];
  return { L, W, xs, zs, roof, levels: B.levels };
}

export function buildGround(layers, renderer) {
  const { L, W, xs, zs } = dims();
  const S = 260, N = 2048, k = N / S; // 260m 를 2048px 에
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d');
  const X = (x) => (x + S / 2) * k, Z = (z) => (z + S / 2) * k;
  g.fillStyle = B.colors.ground; g.fillRect(0, 0, N, N);
  // 미세 그리드 (5m)
  g.strokeStyle = 'rgba(60,70,80,0.10)'; g.lineWidth = 1;
  for (let v = -S / 2; v <= S / 2; v += 5) {
    g.beginPath(); g.moveTo(X(v), 0); g.lineTo(X(v), N); g.stroke();
    g.beginPath(); g.moveTo(0, Z(v)); g.lineTo(N, Z(v)); g.stroke();
  }
  g.strokeStyle = B.colors.groundLine;
  // 도로 (이중선)
  const road = (x0, z0, x1, z1, w) => {
    g.lineWidth = 2;
    const horiz = z0 === z1;
    for (const o of [-w / 2, w / 2]) {
      g.beginPath();
      if (horiz) { g.moveTo(X(x0), Z(z0 + o)); g.lineTo(X(x1), Z(z1 + o)); }
      else { g.moveTo(X(x0 + o), Z(z0)); g.lineTo(X(x1 + o), Z(z1)); }
      g.stroke();
    }
    g.setLineDash([14, 12]); g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(X(x0), Z(z0)); g.lineTo(X(x1), Z(z1)); g.stroke();
    g.setLineDash([]);
  };
  road(-130, -W / 2 - 14, 130, -W / 2 - 14, 9);
  road(-130, W / 2 + 22, 130, W / 2 + 22, 9);
  road(-L / 2 - 16, -130, -L / 2 - 16, 130, 8);
  road(L / 2 + 16, -130, L / 2 + 16, 130, 8);
  // 부지 경계 (일점쇄선)
  g.setLineDash([24, 8, 4, 8]); g.lineWidth = 1.6; g.strokeStyle = 'rgba(30,35,40,0.7)';
  g.strokeRect(X(-L / 2 - 10), Z(-W / 2 - 8), (L + 20) * k, (W + 24) * k);
  g.setLineDash([]);
  // 건물 외곽 + 그리드 라인/라벨
  g.strokeStyle = '#1D2126'; g.lineWidth = 3;
  g.strokeRect(X(-L / 2), Z(-W / 2), L * k, W * k);
  g.lineWidth = 1; g.strokeStyle = 'rgba(30,35,40,0.45)';
  g.font = `${Math.round(1.6 * k)}px Arial`; g.fillStyle = '#2A2F35'; g.textAlign = 'center'; g.textBaseline = 'middle';
  xs.forEach((x, i) => {
    g.beginPath(); g.moveTo(X(x), Z(-W / 2 - 5)); g.lineTo(X(x), Z(W / 2 + 5)); g.stroke();
    g.beginPath(); g.arc(X(x), Z(-W / 2 - 6.5), 1.1 * k, 0, 7); g.stroke();
    g.fillText(String(i + 1), X(x), Z(-W / 2 - 6.5));
  });
  zs.forEach((z, j) => {
    g.beginPath(); g.moveTo(X(-L / 2 - 5), Z(z)); g.lineTo(X(L / 2 + 5), Z(z)); g.stroke();
    g.beginPath(); g.arc(X(-L / 2 - 6.5), Z(z), 1.1 * k, 0, 7); g.stroke();
    g.fillText('ABCDEFGH'[j], X(-L / 2 - 6.5), Z(z));
  });
  // 치수선
  g.lineWidth = 1.2; g.strokeStyle = '#2A2F35';
  const dz = W / 2 + 9;
  g.beginPath(); g.moveTo(X(-L / 2), Z(dz)); g.lineTo(X(L / 2), Z(dz)); g.stroke();
  for (const x of [-L / 2, L / 2]) { g.beginPath(); g.moveTo(X(x) - 6, Z(dz) + 6); g.lineTo(X(x) + 6, Z(dz) - 6); g.stroke(); }
  g.font = `${Math.round(1.4 * k)}px Arial`;
  g.fillText(`${(L * 1000).toLocaleString()}`, X(0), Z(dz) - 0.9 * k);
  g.fillText('HQ PLANT — BLOCK A', X(0), Z(-W / 2 - 10.5));
  // 주변 블록 (도면 느낌)
  g.lineWidth = 1.4; g.strokeStyle = 'rgba(30,35,40,0.55)';
  const blocks = [[-110, -60, 40, 28], [-60, -70, 30, 22], [40, -75, 46, 30], [80, 40, 34, 40], [-100, 45, 50, 30], [-30, 50, 26, 20], [20, 52, 34, 26]];
  for (const [x, z, w, h] of blocks) {
    g.strokeRect(X(x), Z(z), w * k, h * k);
    g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x + w), Z(z + h)); g.stroke();
  }
  // 가장자리 페이드 (하늘과 자연스럽게)
  g.globalCompositeOperation = 'destination-in';
  const rg = g.createRadialGradient(N / 2, N / 2, N * 0.22, N / 2, N / 2, N * 0.5);
  rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, N, N);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: true });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(S, S), mat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  ground.renderOrder = -10;
  ground.matrixAutoUpdate = false; ground.updateMatrix();
  layers.scene.add(ground);
  return ground;
}

export function buildStructure(layers) {
  const { L, W, xs, zs, roof, levels } = dims();
  const C = B.colors;
  const mSteel = layers.material('steel', { color: 0xffffff, roughness: 0.66, metalness: 0.14, envMapIntensity: 0.28 }); // 적갈색 산화철 프라이머
  const mDeck = layers.material('steel', { color: C.deck, opacity: 0.5, roughness: 0.85, metalness: 0.05 }, null, { ao: false });
  const cols = new Batch(GEO.ibeam, mSteel);
  const beams = new Batch(GEO.ibeam, mSteel);
  const braces = new Batch(GEO.box, mSteel);
  const deck = new Batch(GEO.box, mDeck);

  // 기둥: 외곽 긴 변의 격간 기둥은 보라(주요 기둥)
  xs.forEach((x, i) => zs.forEach((z, j) => {
    const primary = (j === 0 || j === zs.length - 1) && i % 2 === 0;
    cols.member([x, 0, z], [x, roof, z], B.column.w, B.column.d, primary ? C.primary : C.steel);
  }));
  // 보: 각 층(지붕 포함)
  levels.slice(1).forEach((y) => {
    const yb = y - B.beam.d / 2 - B.deckThickness / 2;
    zs.forEach((z) => xs.slice(0, -1).forEach((x) => beams.member([x, yb, z], [x + B.bayX, yb, z], B.beam.w, B.beam.d, C.steel)));
    xs.forEach((x) => zs.slice(0, -1).forEach((z) => beams.member([x, yb, z], [x, yb, z + B.bayZ], B.beam.w, B.beam.d, C.steel)));
    // 중간 소보 (길이방향 베이 중앙)
    zs.slice(0, -1).forEach((z) => xs.slice(0, -1).forEach((x) =>
      beams.member([x, yb + 0.08, z + B.bayZ / 2], [x + B.bayX, yb + 0.08, z + B.bayZ / 2], B.beam.w * 0.7, B.beam.d * 0.7, C.steel)));
  });
  // 가새 (양 끝단 베이 + 긴 변 일부)
  for (let li = 0; li < levels.length - 1; li++) {
    const y0 = levels[li], y1 = levels[li + 1] - 0.4;
    const zm = Math.floor(zs.length / 2);
    for (const x of [xs[0], xs[xs.length - 1]]) {
      braces.member([x, y0, zs[zm - 1]], [x, y1, zs[zm]], 0.16, 0.16, C.steel);
      braces.member([x, y0, zs[zm + 1]], [x, y1, zs[zm]], 0.16, 0.16, C.steel);
    }
    for (const z of [zs[0], zs[zs.length - 1]]) for (const bi of [1, Math.floor(xs.length / 2) - 1, xs.length - 3]) {
      braces.member([xs[bi], y0, z], [xs[bi + 1], y1, z], 0.16, 0.16, C.steel);
    }
  }
  // 중간층 데크 (반투명 그레이팅 느낌)
  levels.slice(1, -1).forEach((y) => deck.box(0, y - B.deckThickness / 2, 0, L + 0.4, B.deckThickness, W + 0.4, C.deck));

  layers.add('steel', cols.build({ cast: true }));
  layers.add('steel', beams.build({ cast: true }));
  layers.add('steel', braces.build({ cast: true }));
  const d = deck.build({ receive: true });
  d.userData.renderOrder = 1;
  layers.add('steel', d);
}

/** 바닥 슬래브, 지붕 슬래브, 측면 백색 인클로저(계단실/샤프트/설비실) */
export function buildArch(layers) {
  const { L, W, roof } = dims();
  const C = B.colors;
  const mArch = layers.material('arch', { color: 0xffffff, roughness: 0.8, metalness: 0.0 }, null, { ao: false });
  const boxes = new Batch(GEO.box, mArch);
  boxes.box(0, -0.2, 0, L + 4, 0.4, W + 4, C.slab);                 // 기초 슬래브
  boxes.box(0, roof - 0.12, 0, L + 0.6, 0.24, W + 0.6, C.slab);     // 지붕 슬래브
  // 지붕 파라펫
  boxes.box(0, roof + 0.35, -W / 2 - 0.25, L + 0.6, 0.7, 0.12, C.enclosure);
  boxes.box(0, roof + 0.35, W / 2 + 0.25, L + 0.6, 0.7, 0.12, C.enclosure);
  boxes.box(-L / 2 - 0.25, roof + 0.35, 0, 0.12, 0.7, W + 0.6, C.enclosure);
  boxes.box(L / 2 + 0.25, roof + 0.35, 0, 0.12, 0.7, W + 0.6, C.enclosure);
  // 긴 변(+Z)에 적층된 백색 박스들
  const z0 = W / 2 + 0.3;
  const encl = [
    { x: -28.5, w: 5.5, d: 4.2, y0: 0, y1: roof + 3.2 },   // 계단실 (지붕 위 펜트하우스)
    { x: -18, w: 4, d: 3.2, y0: 0, y1: B.levels[3] },        // 샤프트
    { x: -18, w: 4, d: 3.2, y0: B.levels[3] + 0.2, y1: roof - 0.2 },
    { x: -6, w: 7, d: 3.6, y0: 0, y1: B.levels[2] },         // 전기실
    { x: -6, w: 7, d: 3.6, y0: B.levels[3], y1: B.levels[5] - 0.2 },
    { x: 6.5, w: 5, d: 4.2, y0: 0, y1: roof + 1.6 },         // 엘리베이터/샤프트
    { x: 18, w: 8, d: 3.4, y0: 0, y1: B.levels[1] - 0.1 },   // 창고
    { x: 18, w: 8, d: 3.4, y0: B.levels[4], y1: B.levels[6] - 0.2 },
    { x: 29.5, w: 5, d: 4.2, y0: 0, y1: roof + 3.2 },        // 계단실 2
  ];
  const louv = new Batch(GEO.box, mArch);
  for (const e of encl) {
    boxes.box(e.x, (e.y0 + e.y1) / 2, z0 + e.d / 2, e.w, e.y1 - e.y0, e.d, C.enclosure);
    // 루버/도어 디테일
    for (let y = e.y0 + 1.2; y < e.y1 - 0.8; y += 4.5) {
      louv.box(e.x, y + 0.6, z0 + e.d + 0.02, e.w * 0.55, 0.7, 0.05, C.louver);
    }
  }
  layers.add('arch', boxes.build({ cast: true, receive: true }));
  layers.add('arch', louv.build());
}
