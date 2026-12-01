/**
 * main.js — 렌더러/씬/루프, 스크롤 진행률 매핑, 레이어 가시성, 유체·탱크·순환 연출, 야간(X-ray) 무드, UX 제어
 */
import * as THREE from 'three';
import { BUILDING, STAGES, CAMERA_KEYS, QUALITY } from './config.js';
import { LayerSet, smooth, clamp01, setAOLevels } from './lib.js';
import { buildGround, buildStructure, buildArch } from './building.js';
import { buildElectrical, buildFire, buildControl, buildHVAC, buildPiping, buildDucts, buildUtilities, buildMainPipe, buildTank, buildWorkers, buildFluid, buildCeiling, buildDCC, buildLineMarkers, buildPump } from './systems.js';
import { buildFlowNetwork } from './flow.js';
import { CameraRig } from './camera.js';
import { UI, loadCI, stageIndexAt } from './ui.js';

const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
const isMobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const params = new URLSearchParams(location.search);

/* ───────── Renderer ───────── */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
const pr = () => Math.min(devicePixelRatio || 1, isMobile ? QUALITY.mobilePixelRatio : QUALITY.maxPixelRatio);
renderer.setPixelRatio(pr());
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const HIGH = !isMobile && params.get('quality') !== 'low';
renderer.toneMapping = THREE.NeutralToneMapping; // 색상(배관 컬러 코드) 보존형 톤매핑
renderer.toneMappingExposure = QUALITY.toneMappingExposure;
const useShadows = QUALITY.shadows && HIGH && params.get('shadows') !== '0';
renderer.shadowMap.enabled = useShadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; // 정적 씬 → 필요할 때만 갱신 (드로우콜 절감)

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.04, 800);
const fogDay = new THREE.Color('#E9EBEE'), fogNight = new THREE.Color('#0A1730');
scene.fog = new THREE.Fog(fogDay.clone(), 180, 560);
(function paintSUSSky() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 512;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#c8ced3'); grd.addColorStop(0.4, '#d6dade'); grd.addColorStop(1, '#eceef0');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 512);
  for (let i = 0; i < 500; i++) {
    const y = Math.random() * 512, l = 155 + Math.random() * 80;
    g.strokeStyle = `rgba(${l},${l + 2},${l + 4},${0.12 + Math.random() * 0.28})`;
    g.lineWidth = 0.5 + Math.random() * 1.2;
    g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + (Math.random() - 0.5) * 2); g.stroke();
  }
  const el = document.getElementById('backdrop');
  if (el) el.style.setProperty('--sus-sky', `url(${c.toDataURL('image/png')})`);
})();

/* ───────── 환경맵 (데스크톱 고품질): 하늘-지면 그라디언트 구를 PMREM 으로 구움 → 금속/도장 반사 ───────── */
if (HIGH) {
  const envScene = new THREE.Scene();
  const g = new THREE.SphereGeometry(10, 32, 16);
  const col = [];
  const pos = g.attributes.position;
  const top = new THREE.Color('#D5DADE'), hor = new THREE.Color('#F4F6F8'), bot = new THREE.Color('#C4C8CC');
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 10;
    const c = y > 0 ? hor.clone().lerp(top, Math.pow(y, 0.6)) : hor.clone().lerp(bot, Math.pow(-y, 0.5));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  envScene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 5.5) }));
  sunDisc.position.set(-5, 7, -4); envScene.add(sunDisc);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.03).texture;
  pmrem.dispose();
}

/* ───────── Lights: 반구광 + 방향광 1개 (그림자는 데스크톱만) ───────── */
const hemi = new THREE.HemisphereLight(0xF4F6F8, 0x6A7078, HIGH ? 1.05 : 2.2);
scene.add(hemi);
const hemiBase = hemi.intensity;
const sun = new THREE.DirectionalLight(0xFFF6EA, HIGH ? 2.6 : 1.7);
sun.position.set(-52, 92, -40);
sun.target.position.set(0, 0, 0);
scene.add(sun, sun.target);
const sunBase = sun.intensity;
if (useShadows) {
  sun.castShadow = true;
  const sz = QUALITY.shadowMapSize;
  sun.shadow.mapSize.set(sz, sz);
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 50, bottom: -50, near: 30, far: 240 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; sun.shadow.radius = 4;
}

/* ───────── Build scene ───────── */
const layers = new LayerSet(scene);
layers.Std = HIGH ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial;
setAOLevels(BUILDING.levels, QUALITY.aoStrength);
const ground = buildGround(layers, renderer);
buildStructure(layers);
buildArch(layers);
buildElectrical(layers);
buildFire(layers);
buildControl(layers);
buildHVAC(layers);
buildDucts(layers);
buildUtilities(layers);
buildPiping(layers);
buildCeiling(layers);
buildDCC(layers);
const { anchors } = buildMainPipe(layers);
buildLineMarkers(layers);
const tank = buildTank(layers);
buildPump(layers);
buildWorkers(layers);
const fluid = buildFluid(layers);
const net = buildFlowNetwork(scene, { mobile: !HIGH });
const nightEl = document.getElementById('night');
const VIS_KEYS = ['steel', 'electrical', 'fire', 'control', 'hvac', 'piping', 'duct', 'ceiling', 'dcc', 'upw', 'waste', 'pcw', 'bulk', 'sgas', 'chem', 'arch', 'mainPipe', 'fluid', 'net', 'tank', 'workers'];
const vis = Object.fromEntries(VIS_KEYS.map((k) => [k, 1]));
vis.fluid = 0; vis.net = 0;

const rig = new CameraRig(CAMERA_KEYS);

/* ───────── Scroll ↔ progress ───────── */
const track = document.getElementById('track');
let trackRange = 1;
const measure = () => { trackRange = Math.max(1, track.offsetTop + track.offsetHeight - innerHeight); };
const scrollProgress = () => clamp01(scrollY / trackRange);
const scrollToProgress = (p, smoothScroll = true) => {
  window.scrollTo({ top: p * trackRange, behavior: smoothScroll && !mqReduce.matches ? 'smooth' : 'auto' });
};

const ui = new UI({
  onJump: (i) => { stopAuto(); const s = STAGES[i]; scrollToProgress(i === STAGES.length - 1 ? 1 : (s.start + s.end) / 2); },
});
loadCI();

/* ───────── Autoplay / Pause ───────── */
const btnAuto = document.getElementById('btnAuto');
const btnPause = document.getElementById('btnPause');
let auto = false, autoAcc = 0, paused = false;
function setAuto(on) {
  auto = on; autoAcc = scrollY;
  btnAuto.setAttribute('aria-pressed', String(on));
  btnAuto.querySelector('span').textContent = on ? '정지' : '자동재생';
  if (on && scrollProgress() >= 0.999) { window.scrollTo(0, 0); autoAcc = 0; }
}
function stopAuto() { if (auto) setAuto(false); }
function setPaused(on) {
  paused = on;
  btnPause.setAttribute('aria-pressed', String(on));
  btnPause.querySelector('span').textContent = on ? '재개' : '일시정지';
}
btnAuto.addEventListener('click', () => setAuto(!auto));
btnPause.addEventListener('click', () => setPaused(!paused));
['wheel', 'touchstart'].forEach((ev) => addEventListener(ev, stopAuto, { passive: true }));
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,textarea')) return;
  if (e.key === 'p' || e.key === 'P') setPaused(!paused);
  else if (e.key === 'a' || e.key === 'A') setAuto(!auto);
  else if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End'].includes(e.key)) stopAuto();
});

/* ───────── Resize ───────── */
const size = { w: innerWidth, h: innerHeight };
function onResize() {
  size.w = innerWidth; size.h = innerHeight;
  renderer.setPixelRatio(pr());
  renderer.setSize(size.w, size.h, false);
  camera.aspect = size.w / size.h;
  camera.updateProjectionMatrix();
  measure();
}
addEventListener('resize', onResize);
onResize();

/* ───────── Frame ───────── */
const clock = new THREE.Clock();
const pos = new THREE.Vector3(), tgt = new THREE.Vector3();
let p = params.has('p') ? clamp01(parseFloat(params.get('p'))) : scrollProgress();
if (params.has('p')) requestAnimationFrame(() => scrollToProgress(p, false));
let animTime = 0, lastShadow = -1, frames = 0, lastCapT = null;

function visTargets(pp) {
  const s = STAGES[stageIndexAt(pp)];
  return s.vis;
}

function frame() {
  // 녹화/검수용 결정적 모드: window.__hqCapture = { p, t } 를 지정하면 진행률·시간을 고정 스텝으로 사용
  const cap = window.__hqCapture;
  const dt = cap ? (cap.t !== lastCapT ? 1 / 30 : 0) : Math.min(clock.getDelta(), 0.1);
  lastCapT = cap ? cap.t : null;
  if (cap) animTime = cap.t;
  else if (!paused) animTime += dt * (mqReduce.matches ? 0.35 : 1);

  if (auto && !cap) {
    autoAcc += (trackRange / QUALITY.autoplaySeconds) * dt;
    window.scrollTo(0, autoAcc);
    if (autoAcc >= trackRange) setAuto(false);
  }

  // 스크롤 → 진행률 (감쇠 추종; reduced-motion 이면 즉시)
  const pt = scrollProgress();
  if (cap) p = cap.p;
  else if (mqReduce.matches) p = pt;
  else { p += (pt - p) * (1 - Math.exp(-dt * QUALITY.scrollDamping)); if (Math.abs(pt - p) < 1e-5) p = pt; }

  // 카메라
  let fov = rig.sample(p, pos, tgt);
  if (cap?.cam) {
    pos.set(...cap.cam.pos);
    tgt.set(...cap.cam.target);
    if (cap.cam.fov) fov = cap.cam.fov;
  }
  const aspect = size.w / size.h;
  if (aspect < 1) fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * Math.min(1.75, 1 / aspect * 0.82)));
  // 시네마틱 미세 드리프트 (거리 비례, 일시정지·모션감소 시 정지)
  if (!mqReduce.matches && !paused && !cap?.cam) {
    const d = pos.distanceTo(tgt) * 0.0035;
    pos.x += Math.sin(animTime * 0.31) * d; pos.y += Math.sin(animTime * 0.23 + 1.3) * d * 0.6; pos.z += Math.cos(animTime * 0.27) * d;
  }
  camera.position.copy(pos);
  if (cap?.cam?.up) camera.up.set(...cap.cam.up);
  else camera.up.set(0, 1, 0);
  camera.lookAt(tgt);
  if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); }

  // 레이어 가시성 (시간 기반 보간)
  const target = visTargets(p);
  const k = (mqReduce.matches || cap?.snap) ? 1 : 1 - Math.exp(-dt * QUALITY.visDamping); // cap.snap: 검수용 즉시 전환
  let changing = false;
  const stage = STAGES[stageIndexAt(p)];
  const pulse = paused ? 0.06 : 0.05 + 0.04 * Math.sin(animTime * 3.2);
  for (const key of VIS_KEYS) {
    const t = target[key] ?? 1;
    const v = Math.abs(t - vis[key]) < 0.002 ? t : vis[key] + (t - vis[key]) * k;
    if (v !== vis[key]) changing = true;
    vis[key] = v;
    const glow = stage.trade && stage.trade === key ? pulse : 0;
    layers.set(key, v, glow);
  }
  // 그림자: 레이어 전환 중일 때만 갱신
  if (useShadows && (changing || lastShadow < 0)) { renderer.shadowMap.needsUpdate = true; lastShadow = 1; }

  // 유체: 1번 배관 내부 진입(0.79~) → 기계실 탱크 도달(0.868)
  const fill = 0.32 * smooth(0.81, 0.84, p) + 0.68 * smooth(0.845, 0.878, p);
  fluid.update(animTime, fill, vis.fluid);
  const level = 0.88 * smooth(0.875, 0.905, p);
  // 순환: 압력용기 → 펌프 → 입상관 → 헤더 → 분기 → 하강관 → 1번 배관 → 압력용기
  const reveal = smooth(0.91, 0.955, p);
  net.update(animTime, reveal, vis.net);
  const arrive = smooth(0.875, 0.892, p) * (1 - smooth(0.91, 0.925, p));
  const loopPulse = smooth(0.915, 0.94, p) * (0.5 + 0.5 * Math.sin(animTime * 2.6));
  const glow = Math.max(arrive * (0.75 + 0.25 * Math.sin(animTime * 4)), loopPulse * 0.85);
  tank.setFill(level, glow);
  tank.shellMat.emissive.setRGB(0.07, 0.08, 0.1).multiplyScalar(glow * 0.55);
  // 야간(X-ray) 무드: 하늘 → 딥 네이비, 지면·조명 디밍
  // X-ray 구간만 잠시 디밍하고, 순환·엔딩은 히어로와 같은 SUS 실버로 복귀
  const night = smooth(0.886, 0.912, p) * (1 - smooth(0.915, 0.938, p));
  if (Math.abs(night - (nightEl._v ?? -1)) > 1e-3) {
    nightEl._v = night;
    nightEl.style.opacity = night.toFixed(3);
    ground.material.color.setScalar(1 - 0.84 * night);
    hemi.intensity = hemiBase * (1 - 0.5 * night);
    sun.intensity = sunBase * (1 - 0.6 * night);
    scene.fog.color.copy(fogDay).lerp(fogNight, night);
    document.body.classList.toggle('is-night', night > 0.5);
  }

  document.body.classList.toggle('past', scrollY > trackRange + innerHeight * 0.3);
  renderer.render(scene, camera);
  ui.update(p, camera, anchors, size);

  if (++frames === 2) document.getElementById('loader').classList.add('done');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ───────── 디버그/검증용 훅 ───────── */
window.__hq = {
  renderer, scene, camera,
  get progress() { return p; },
  get calls() { return renderer.info.render.calls; },
  info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs?.length }),
  go: (pp) => { scrollToProgress(pp, false); },
  get trackRange() { return trackRange; },
  stages: STAGES, building: BUILDING, net,
};
