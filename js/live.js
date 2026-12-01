/**
 * live.js — 엔딩 '전 공종 가동' 장면: 모든 공종 라인에 유체·기체·전류·신호 흐름 + 장비 표시등
 *   기존 레이어(InstancedMesh)의 직선 부재를 추출 → 흐름 셸 InstancedMesh 1개 + 표시등 Points 1개 = 2 드로우콜
 *   kind 0 액체(물·케미컬) / 1 기체(가스, 짧고 빠른 대시) / 2 공기(덕트·외조기) / 3 전류·신호(펄스)
 */
import * as THREE from 'three';
import { BUILDING as B } from './config.js?v=20261201g';

const C = B.colors;
const SPEC = {
  piping: { kind: 0, color: '#3ACBFF', amp: 0.3 },  // 흑관 CWS → 청록 유동
  fire: { kind: 0, color: '#FF2B2B', amp: 1.4, thick: 1.5 },
  upw: { kind: 0, color: '#C8F7FF' },
  waste: { kind: 0, color: '#FFFFFF' },
  pcw: { kind: 0, color: '#2F86FF', amp: 0.6 },
  chem: { kind: 0, inst: true },
  bulk: { kind: 1, inst: true },
  sgas: { kind: 1, inst: true },
  dcc: { kind: 1, color: '#7FE6FF' },
  duct: { kind: 2, color: '#A9E4FF', box: 1.6, amp: 0.55 },
  hvac: { kind: 2, color: '#C4EEFF', box: 1.6, amp: 0.7 },
  electrical: { kind: 3, color: '#FFC21A', amp: 1.5 },
  control: { kind: 3, color: '#2BE38A', amp: 1.5, comm: { match: C.telecom, color: '#C77DFF' } },
};
const LED_LAYERS = ['electrical', 'control', 'dcc', 'hvac'];

function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function buildLiveNetwork(layers, scene, { mobile = false } = {}) {
  const rnd = mulberry(20261201);
  const m4 = new THREE.Matrix4(), cx = new THREE.Vector3(), cy = new THREE.Vector3(), cz = new THREE.Vector3(), t = new THREE.Vector3();
  const col = new THREE.Color(), tmp = new THREE.Color();
  const segs = []; // { a:Vector3(mid), dir, len, r, color, kind }
  const leds = []; // [x,y,z, r,g,b]
  const MAX = mobile ? 2200 : 4200;

  for (const key of Object.keys(layers.layers)) {
    const spec = SPEC[key], L = layers.layers[key];
    for (const mesh of L.meshes) {
      if (!mesh.isInstancedMesh) continue;
      mesh.updateWorldMatrix(true, false);
      const g = mesh.geometry, isCyl = g.type === 'CylinderGeometry', isBox = g.type === 'BoxGeometry';
      const basic = mesh.material?.isMeshBasicMaterial;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m4);
        m4.premultiply(mesh.matrixWorld);
        m4.extractBasis(cx, cy, cz);
        t.setFromMatrixPosition(m4);
        const sx = cx.length(), sy = cy.length(), sz = cz.length();
        if (mesh.instanceColor) mesh.getColorAt(i, col); else col.set(0xffffff);
        // 장비 표시등 (패널 LED)
        if (basic && isBox && LED_LAYERS.includes(key) && Math.max(sx, sy, sz) < 0.09) {
          leds.push([t.x, t.y, t.z, col.r, col.g, col.b]);
          continue;
        }
        if (!spec || basic) continue;
        let axis, len, rad;
        if (isCyl) { axis = cy; len = sy; rad = Math.max(sx, sz); if (len < 1.2 || rad > 0.6) continue; rad = Math.max(0.02, rad * (spec.kind === 2 ? 0.8 : 0.62) * (spec.thick ?? 1)); }
        else if (isBox) {
          const d = [[cx, sx, Math.max(sy, sz)], [cy, sy, Math.max(sx, sz)], [cz, sz, Math.max(sx, sy)]].sort((p, q) => q[1] - p[1])[0];
          axis = d[0]; len = d[1]; rad = d[2] * 0.5;
          const lim = spec.box ?? 0.26;
          if (len < 1.5 || d[2] > lim || len < d[2] * 4) continue;
          rad = spec.kind === 3 ? Math.max(0.07, rad * 1.3) : Math.max(0.035, rad * (spec.kind === 2 ? 0.75 : 1.1));
        } else continue;
        let c = spec.color, kind = spec.kind;
        if (spec.comm) { tmp.set(spec.comm.match); if (Math.abs(tmp.r - col.r) + Math.abs(tmp.g - col.g) + Math.abs(tmp.b - col.b) < 0.06) c = spec.comm.color; }
        const cc = spec.inst ? col.clone().lerp(new THREE.Color(0xffffff), 0.12) : new THREE.Color(c);
        segs.push({ p: t.clone(), dir: axis.clone().normalize(), len, rad, color: cc, kind, amp: spec.amp ?? 1 });
      }
    }
  }
  // 너무 많으면 균등 솎기
  let list = segs;
  if (segs.length > MAX) { const k = segs.length / MAX; list = []; for (let i = 0; i < MAX; i++) list.push(segs[Math.floor(i * k)]); }

  const geo = new THREE.CylinderGeometry(1, 1, 1, mobile ? 5 : 7, 1, true);
  const n = list.length;
  const aLen = new Float32Array(n), aKind = new Float32Array(n), aPhase = new Float32Array(n), aAmp = new Float32Array(n), aCol = new Float32Array(n * 3);
  const mesh = new THREE.InstancedMesh(geo, null, n);
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), s = new THREE.Vector3();
  list.forEach((S, i) => {
    q.setFromUnitVectors(up, S.dir);
    m4.compose(S.p, q, s.set(S.rad, S.len, S.rad));
    mesh.setMatrixAt(i, m4);
    aLen[i] = S.len; aKind[i] = S.kind; aPhase[i] = rnd() * 20; aAmp[i] = S.amp;
    aCol.set([S.color.r, S.color.g, S.color.b], i * 3);
  });
  geo.setAttribute('aLen', new THREE.InstancedBufferAttribute(aLen, 1));
  geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(aKind, 1));
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(aPhase, 1));
  geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(aCol, 3));
  geo.setAttribute('aAmp', new THREE.InstancedBufferAttribute(aAmp, 1));

  const uniforms = { uTime: { value: 0 }, uOpacity: { value: 0 } };
  mesh.material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending,
    vertexShader: /* glsl */`
      attribute float aLen; attribute float aKind; attribute float aPhase; attribute float aAmp; attribute vec3 aCol;
      varying float vD; varying float vKind; varying vec3 vCol; varying float vFace; varying float vAmp;
      void main(){
        vAmp = aAmp; vD = (position.y + 0.5) * aLen + aPhase; vKind = aKind; vCol = aCol;
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal);
        vFace = abs(dot(n, normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uOpacity;
      varying float vD; varying float vKind; varying vec3 vCol; varying float vFace; varying float vAmp;
      void main(){
        float a; vec3 c = vCol;
        if (vKind < 0.5) {            // 액체: 중간 대시 + 맥동
          float s = fract(vD / 1.8 - uTime * 1.3);
          float dash = smoothstep(0.0, 0.12, s) * smoothstep(0.78, 0.38, s);
          a = 0.30 + 0.70 * dash; c = mix(c, vec3(1.0), 0.28 * dash);
        } else if (vKind < 1.5) {     // 기체: 짧고 빠른 대시, 밝고 가벼움
          float s = fract(vD / 0.8 - uTime * 3.2);
          float dash = smoothstep(0.0, 0.08, s) * smoothstep(0.45, 0.18, s);
          a = 0.22 + 0.78 * dash; c = mix(c, vec3(1.0), 0.40 * dash);
        } else if (vKind < 2.5) {     // 공기: 길고 부드러운 기류 스트릭
          float s = fract(vD / 3.2 - uTime * 0.9);
          float dash = smoothstep(0.0, 0.3, s) * smoothstep(1.0, 0.55, s);
          a = 0.10 + 0.42 * dash; c = mix(c, vec3(1.0), 0.3);
        } else {                      // 전류·신호: 빠른 펄스 머리 + 꼬리
          float s = fract(vD / 5.0 - uTime * 2.6);
          float head = pow(s, 9.0);
          a = 0.26 + 0.74 * head; c = mix(c, vec3(1.0), 0.55 * head);
        }
        a *= (0.55 + 0.45 * vFace) * vAmp;
        gl_FragColor = vec4(c * (0.9 + 0.5 * min(a, 1.0)), min(a, 1.0) * uOpacity);
      }`,
  });
  mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 10; mesh.matrixAutoUpdate = false;
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);

  // ── 장비 표시등 (LED 깜빡임) + 압력용기·펌프 가동 표시
  const T = B.tank;
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    leds.push([T.x + Math.cos(a) * (T.r + 0.04), (T.skirt ?? 1.1) + T.h * 0.5, T.z + Math.sin(a) * (T.r + 0.04), 0.22, 0.95, 0.5]);
  }
  const lp = new Float32Array(leds.length * 3), lc = new Float32Array(leds.length * 3), ls = new Float32Array(leds.length);
  leds.forEach((l, i) => { lp.set(l.slice(0, 3), i * 3); lc.set(l.slice(3), i * 3); ls[i] = rnd() * 6.28; });
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  pg.setAttribute('aCol', new THREE.BufferAttribute(lc, 3));
  pg.setAttribute('aSeed', new THREE.BufferAttribute(ls, 1));
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute vec3 aCol; attribute float aSeed; uniform float uTime; varying vec3 vCol; varying float vB;
      void main(){ vCol = aCol; vB = 0.45 + 0.55 * step(0.0, sin(uTime * (2.0 + fract(aSeed) * 3.0) + aSeed));
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(260.0 / -mv.z, 2.5, 14.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`
      uniform float uOpacity; varying vec3 vCol; varying float vB;
      void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;
        float k = smoothstep(0.5, 0.0, r); gl_FragColor = vec4((vCol * 1.2 + vec3(0.25) * k) * k * vB * uOpacity, 1.0); }`,
  }));
  pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 14;
  scene.add(pts);

  return {
    count: n, leds: leds.length,
    stats: list.reduce((o, S) => { o[S.kind] = (o[S.kind] || 0) + 1; return o; }, {}), total: segs.length,
    update(time, opacity) {
      const v = opacity > 0.01;
      mesh.visible = pts.visible = v;
      if (!v) return;
      uniforms.uTime.value = time; uniforms.uOpacity.value = opacity;
    },
  };
}
