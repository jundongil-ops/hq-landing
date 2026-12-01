/**
 * flow.js — 폐회로 순환 배관망 (Closed-Loop Recirculation)
 *   탱크 → 펌프 → 공급 입상관 → 층별 헤더 → 분기(설비) → 환수 하강관 → 1번 배관 → 탱크
 * 모든 경로를 하나의 BufferGeometry 로 병합 → 코어(1) + 글로우 헤일로(1) + 파티클(1) = 3 드로우콜.
 * 각 정점은 탱크로부터의 유로 거리(aDist, m)와 공급/환수 비율(aType)을 가집니다.
 *   - 셰이더: 거리 기반 스크롤 대시(유동) + 공급(청록)→환수(앰버) 그라디언트 + 프레넬 + 리빌 선단 하이라이트
 *   - 후처리(bloom) 없이 가산 혼합 헤일로 튜브 + 포인트 스프라이트로 글로우 표현
 */
import * as THREE from 'three';
import { BUILDING as B, QUALITY } from './config.js?v=20261201b';
import { dims } from './building.js?v=20261201b';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** 직교 폴리라인 → 모서리 라운드(fillet) CurvePath */
function poly(pts, rc = 0.55) {
  const path = new THREE.CurvePath();
  let prev = pts[0].clone();
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (i < pts.length - 1) {
      const n = pts[i + 1];
      const a = p.clone().sub(prev), b = n.clone().sub(p);
      const r = Math.min(rc, a.length() / 2, b.length() / 2);
      const p0 = p.clone().addScaledVector(a.normalize(), -r);
      const p1 = p.clone().addScaledVector(b.normalize(), r);
      if (p0.distanceTo(prev) > 1e-4) path.add(new THREE.LineCurve3(prev, p0));
      path.add(new THREE.QuadraticBezierCurve3(p0, p.clone(), p1));
      prev = p1;
    } else path.add(new THREE.LineCurve3(prev, p.clone()));
  }
  return path;
}

export function buildFlowNetwork(scene, { mobile = false } = {}) {
  const { levels } = dims();
  const L = B.loop, T = B.tank, M = B.mainPipe;
  const bandY = (ti) => levels[ti] + 2.0;
  const routes = []; // { path, d0, t0, t1, r }
  const add = (pts, d0, t0, t1, r = 0.1) => {
    const path = poly(pts);
    const len = path.getLength();
    routes.push({ path, d0, t0, t1, r, len });
    return d0 + len;
  };

  // 1) 탱크 → 펌프 → 공급 입상관 (최상층 밴드 높이까지)
  const py = 0.9, ny = (T.skirt ?? 1.1) + 0.25, topY = bandY(6);
  const sPts = [V(T.x, ny, T.z + T.r), V(T.x, ny, L.pumpZ), V(T.x, py, L.pumpZ), V(L.riserX, py, L.pumpZ), V(L.riserX, topY, L.pumpZ)];
  add(sPts, 0, 0, 0, 0.22);  // 입상관은 본관 굵기에 가깝게, 글로우가 잘 보이게
  const riserBase = (T.r - 0.2 - (L.pumpZ - T.z)) * -1 + (L.riserX - T.x); // 수평 길이(근사)
  const dAt = (y) => Math.abs(riserBase) + (y - py);

  // 2) 층별 공급 헤더 + 분기 루프
  //    홀수층: 공급 헤더(서향) → 서측 환수 하강관 → 1번 배관 → 탱크
  //    짝수층: 공급 헤더(서향) → 서측 끝에서 환수 헤더로 전환(동향) → 동측 환수 입상관 → 탱크
  const TIERS = [null,
    { zS: 1.5 }, { zS: 2.8, zR: 7.8 }, { zS: -7.15 }, { zS: 1.5, zR: 8.45 }, { zS: 2.8 }, { zS: 1.5, zR: 7.15 }];
  const xT = 20.5, xW = -33.2, ER = { x: 32.6, z: 9.8 };
  let dDown = 0, dEast = 0;
  for (let ti = 1; ti <= 6; ti++) {
    const y = bandY(ti), { zS, zR } = TIERS[ti], d0 = dAt(y);
    let pts, t1;
    if (zR === undefined) { pts = [V(L.riserX, y, L.pumpZ), V(xT, y, L.pumpZ), V(xT, y, zS), V(L.downX, y, zS), V(L.downX, y, M.z)]; t1 = 0.55; }
    else { pts = [V(L.riserX, y, L.pumpZ), V(xT, y, L.pumpZ), V(xT, y, zS), V(xW, y, zS), V(xW, y, zR), V(ER.x, y, zR), V(ER.x, y, ER.z)]; t1 = 1.0; }
    const dEnd = add(pts, d0, 0.0, t1, 0.12);
    if (zR === undefined) dDown = Math.max(dDown, dEnd); else dEast = Math.max(dEast, dEnd);
    // 분기: 공급 헤더 → 하향 → 공정 설비 → 복귀 (공급→환수 그라디언트)
    const lv = levels[ti];
    for (const bx of [-25.7, -5.7, 4.3]) {
      const dB = d0 + (L.riserX - xT) + Math.abs(zS - L.pumpZ) + (xT - bx);
      const zEq = zS > -2 ? -1.9 : -3.2;
      add([V(bx, y, zS), V(bx, lv + 1.35, zS), V(bx, lv + 1.35, zEq), V(bx + 0.9, lv + 1.35, zEq), V(bx + 0.9, lv + 1.35, zS), V(bx + 0.9, y, zS)], dB, 0.05, 0.9, 0.07);
    }
  }
  // 3) DCC 냉수 공급 (최상층 리턴 구간 코일 헤더, 양측) → 서측 하강관
  for (const side of [-1, 1]) {
    const y = levels[6] + 0.6 + (side > 0 ? 0.25 : 0), zc = side * 12.08, d0 = dAt(y);
    const e = add([V(L.riserX, y, L.pumpZ), V(xT - 1.2, y, L.pumpZ), V(xT - 1.2, y, zc), V(B.cleanZone.x0 - 0.6, y, zc), V(L.downX, y, zc), V(L.downX, y, M.z)], d0, 0.0, 0.6, 0.095);
    dDown = Math.max(dDown, e);
  }
  // 4) 동측 환수 입상관 → 지상 환수관 → 탱크 (동측)
  add([V(ER.x, bandY(6), ER.z), V(ER.x, 1.2, ER.z), V(ER.x, 1.2, T.z), V(T.x + T.r - 0.1, 1.2, T.z)], dEast, 1.0, 1.0, 0.15);
  // 5) 서측 환수 하강관 → 1번 배관 → 기계실 탱크
  const dLine = add([V(L.downX, levels[6] + 0.85, M.z), V(L.downX, M.y, M.z)], dDown, 0.6, 1.0, 0.15);
  const dW = add([V(L.downX, M.y, M.z), V(M.x1, M.y, M.z), V(M.x1, M.y, T.z), V(T.x - T.r + 0.1, M.y, T.z)], dLine, 1.0, 1.0, 0.18);
  const dMax = Math.max(dW, routes.reduce((m, R) => Math.max(m, R.d0 + R.len), 0));

  // ── 지오메트리 병합 (코어 / 헤일로)
  const makeMerged = (radScale, radial) => {
    const pos = [], nor = [], dist = [], typ = [], idx = [];
    let base = 0;
    for (const R of routes) {
      const segs = Math.max(4, Math.ceil(R.len / 0.3));
      const g = new THREE.TubeGeometry(R.path, segs, R.r * radScale, radial, false);
      const gp = g.attributes.position.array, gn = g.attributes.normal.array, gu = g.attributes.uv.array;
      for (let i = 0; i < gp.length / 3; i++) {
        pos.push(gp[i * 3], gp[i * 3 + 1], gp[i * 3 + 2]);
        nor.push(gn[i * 3], gn[i * 3 + 1], gn[i * 3 + 2]);
        const u = gu[i * 2];
        dist.push(R.d0 + u * R.len);
        typ.push(R.t0 + (R.t1 - R.t0) * u);
      }
      const gi = g.index.array;
      for (let i = 0; i < gi.length; i++) idx.push(gi[i] + base);
      base += gp.length / 3;
      g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('aDist', new THREE.Float32BufferAttribute(dist, 1));
    geo.setAttribute('aType', new THREE.Float32BufferAttribute(typ, 1));
    geo.setIndex(base > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    geo.computeBoundingSphere();
    return geo;
  };

  const uniforms = {
    uTime: { value: 0 }, uReveal: { value: 0 }, uOpacity: { value: 0 }, uMax: { value: dMax },
    uSupply: { value: new THREE.Color(B.colors.flowSupply) }, uReturn: { value: new THREE.Color(B.colors.flowReturn) },
  };
  const vert = /* glsl */`
    attribute float aDist; attribute float aType;
    varying float vDist; varying float vType; varying vec3 vN; varying vec3 vV;
    void main(){ vDist = aDist; vType = aType;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv; }`;
  const coreMat = new THREE.ShaderMaterial({
    uniforms, vertexShader: vert, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: /* glsl */`
      uniform float uTime, uReveal, uOpacity, uMax; uniform vec3 uSupply, uReturn;
      varying float vDist; varying float vType; varying vec3 vN; varying vec3 vV;
      void main(){
        if (vDist > uReveal) discard;
        float s = fract(vDist / 2.4 - uTime * 1.25);                 // 유동 대시 (약 3 m/s)
        float dash = smoothstep(0.0, 0.12, s) * smoothstep(0.75, 0.35, s);
        float s2 = fract(vDist / 9.0 - uTime * 0.33);                // 느린 맥동 펄스
        float wave = smoothstep(0.0, 0.05, s2) * smoothstep(0.35, 0.06, s2);
        float head = (1.0 - step(uMax - 0.5, uReveal)) * smoothstep(uReveal - 3.0, uReveal, vDist);
        float facing = abs(dot(vN, vV));
        vec3 base = mix(uSupply, uReturn, smoothstep(0.35, 0.75, vType));
        vec3 col = base * (0.55 + 1.15 * dash + 1.05 * wave) + vec3(1.0) * (0.5 * pow(facing, 3.0) * dash + 1.35 * head);
        gl_FragColor = vec4(col * uOpacity, 1.0);
      }`,
  });
  const haloMat = new THREE.ShaderMaterial({
    uniforms, vertexShader: vert, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
    fragmentShader: /* glsl */`
      uniform float uTime, uReveal, uOpacity, uMax; uniform vec3 uSupply, uReturn;
      varying float vDist; varying float vType; varying vec3 vN; varying vec3 vV;
      void main(){
        if (vDist > uReveal) discard;
        float facing = abs(dot(vN, vV));
        float soft = pow(facing, 2.2);                                   // 중심 밝고 가장자리 소멸 → 블룸 느낌
        float s = fract(vDist / 2.4 - uTime * 1.25);
        float dash = smoothstep(0.0, 0.12, s) * smoothstep(0.75, 0.35, s);
        float head = (1.0 - step(uMax - 0.5, uReveal)) * smoothstep(uReveal - 4.0, uReveal, vDist);
        vec3 base = mix(uSupply, uReturn, smoothstep(0.35, 0.75, vType));
        gl_FragColor = vec4(base * soft * (0.38 + 0.35 * dash + 0.75 * head) * uOpacity, 1.0);
      }`,
  });
  const core = new THREE.Mesh(makeMerged(1, 8), coreMat);
  const halo = new THREE.Mesh(makeMerged(mobile ? 3.0 : 3.8, 8), haloMat);
  core.renderOrder = 11; halo.renderOrder = 12;
  for (const m of [core, halo]) { m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; scene.add(m); }

  // ── 글로우 파티클 (Points + 가산 스프라이트) — 경로를 0.25 m 간격으로 미리 샘플링
  const STEP = 0.25;
  const samples = routes.map((R) => {
    const n = Math.max(2, Math.ceil(R.len / STEP) + 1);
    const arr = new Float32Array(n * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { R.path.getPointAt(Math.min(1, (i * STEP) / R.len), v); arr.set([v.x, v.y, v.z], i * 3); }
    return { arr, n };
  });
  const totalLen = routes.reduce((a, R) => a + R.len, 0);
  const N = Math.round(QUALITY.netParticles * (mobile ? 0.5 : 1));
  const seeds = [];
  for (let i = 0; i < N; i++) {
    // 앞쪽 40% 파티클은 공급 입상관(경로 0)에 몰아 상승 구간이 반짝이게
    let k, off;
    if (i < N * 0.4 && routes[0]) {
      k = 0; off = Math.random();
    } else {
      let r = Math.random() * totalLen; k = 0;
      while (k < routes.length - 1 && r > routes[k].len) { r -= routes[k].len; k++; }
      off = Math.random();
    }
    seeds.push({ k, off, v: 0.85 + Math.random() * 0.35 });
  }
  const pPos = new Float32Array(N * 3), pCol = new Float32Array(N * 3);
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const gx = cv.getContext('2d'); const rg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.25, 'rgba(255,255,255,0.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  gx.fillStyle = rg; gx.fillRect(0, 0, 64, 64);
  const pMat = new THREE.PointsMaterial({ size: 1.45, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, opacity: 0 });
  const points = new THREE.Points(pGeo, pMat);
  points.frustumCulled = false; points.visible = false; points.renderOrder = 13;
  scene.add(points);
  const cS = new THREE.Color(B.colors.flowSupply), cR = new THREE.Color(B.colors.flowReturn), cT = new THREE.Color();

  return {
    maxDist: dMax,
    /** reveal: 0..1 (탱크에서부터 유로가 채워지는 비율), opacity: 0..1 */
    update(time, reveal, opacity) {
      const vis = opacity > 0.01 && reveal > 0.001;
      core.visible = halo.visible = points.visible = vis;
      if (!vis) return;
      const rv = reveal * (dMax + 0.5);
      uniforms.uTime.value = time; uniforms.uReveal.value = rv; uniforms.uOpacity.value = opacity;
      pMat.opacity = opacity;
      const speed = 3.0;
      for (let i = 0; i < N; i++) {
        const sd = seeds[i], R = routes[sd.k], S = samples[sd.k];
        const u = (sd.off + (time * speed * sd.v) / R.len) % 1;
        const d = R.d0 + u * R.len;
        if (d > rv) { pPos[i * 3 + 1] = -9999; continue; }
        const f = (u * R.len) / STEP, j = Math.min(S.n - 2, Math.floor(f)), t = f - j;
        for (let c = 0; c < 3; c++) pPos[i * 3 + c] = S.arr[j * 3 + c] + (S.arr[(j + 1) * 3 + c] - S.arr[j * 3 + c]) * t;
        const ty = R.t0 + (R.t1 - R.t0) * u;
        cT.copy(cS).lerp(cR, THREE.MathUtils.smoothstep(ty, 0.35, 0.75));
        pCol[i * 3] = cT.r; pCol[i * 3 + 1] = cT.g; pCol[i * 3 + 2] = cT.b;
      }
      pGeo.attributes.position.needsUpdate = true;
      pGeo.attributes.color.needsUpdate = true;
    },
  };
}
