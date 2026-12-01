import * as THREE from 'three';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const _c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
const ZAX = new THREE.Vector3(0, 0, 1);

/** 공유 지오메트리 (모든 배치가 재사용) */
export const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12, 1),
  cylLo: new THREE.CylinderGeometry(1, 1, 1, 7, 1),
  hex: new THREE.CylinderGeometry(1, 1, 1, 6, 1),
  sphere: new THREE.SphereGeometry(1, 10, 8),
  ibeam: makeIProfile(),
};

/** 단위 크기(폭1 × 춤1) H형강 단면을 Y축으로 압출(길이 1, 중심 원점) */
function makeIProfile() {
  const tf = 0.16, tw = 0.12, h = 0.5, w = 0.5;
  const s = new THREE.Shape();
  s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, -h + tf); s.lineTo(tw / 2, -h + tf);
  s.lineTo(tw / 2, h - tf); s.lineTo(w, h - tf); s.lineTo(w, h); s.lineTo(-w, h);
  s.lineTo(-w, h - tf); s.lineTo(-tw / 2, h - tf); s.lineTo(-tw / 2, -h + tf); s.lineTo(-w, -h + tf); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  g.rotateX(-Math.PI / 2); // 압출축 → +Y, 단면 X=플랜지 폭, Z=춤(웹 방향)
  return g;
}

/**
 * Batch: 같은 지오메트리/재질의 반복 요소를 InstancedMesh 1개(=드로우콜 1회)로 묶습니다.
 */
export class Batch {
  constructor(geometry, material) {
    this.geometry = geometry;
    this.material = material;
    this.mats = [];
    this.cols = [];
  }
  push(matrix, color) {
    this.mats.push(matrix.clone());
    this.cols.push(_c.set(color ?? 0xffffff).clone());
    return this;
  }
  /** 축 정렬 박스 (중심, 크기) */
  box(cx, cy, cz, sx, sy, sz, color) {
    _m.compose(_p.set(cx, cy, cz), _q.identity(), _s.set(sx, sy, sz));
    return this.push(_m, color);
  }
  /** a→b 를 잇는 부재. sx/sz = 단면 크기, hint = 단면 Z축이 향할 방향(보: 위, 기둥: Z) */
  member(a, b, sx, sz, color, hint) {
    _a.set(...a); _b.set(...b);
    _y.subVectors(_b, _a);
    const len = _y.length();
    _y.normalize();
    let h = hint || (Math.abs(_y.y) > 0.9 ? ZAX : UP);
    _x.crossVectors(_y, h);
    if (_x.lengthSq() < 1e-6) _x.crossVectors(_y, Math.abs(_y.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : ZAX);
    _x.normalize();
    _z.crossVectors(_x, _y).normalize();
    _m.makeBasis(_x, _y, _z);
    _m.scale(_s.set(sx, len, sz));
    _m.setPosition(_p.addVectors(_a, _b).multiplyScalar(0.5));
    return this.push(_m, color);
  }
  /** 원통 부재 (배관) */
  seg(a, b, r, color) { return this.member(a, b, r, r, color); }
  /** 임의 변환 */
  trs(pos, quat, scale, color) {
    _m.compose(_p.set(...pos), quat || _q.identity(), _s.set(...scale));
    return this.push(_m, color);
  }
  sphere(c, r, color) { return this.trs(c, null, [r, r, r], color); }
  build({ cast = false, receive = false } = {}) {
    const n = this.mats.length;
    if (!n) return null;
    const mesh = new THREE.InstancedMesh(this.geometry, this.material, n);
    for (let i = 0; i < n; i++) {
      mesh.setMatrixAt(i, this.mats[i]);
      mesh.setColorAt(i, this.cols[i]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    mesh.userData.caster = cast;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }
}

/**
 * 직교 배관 런: 포인트 사이를 원통으로 잇고, 꺾이는 지점에 엘보(구) 추가
 */
export function pipeRun(pipes, joints, pts, r, color) {
  for (let i = 0; i < pts.length - 1; i++) pipes.seg(pts[i], pts[i + 1], r, color);
  for (let i = 1; i < pts.length - 1; i++) joints.sphere(pts[i], r * 1.08, color);
}

/**
 * LayerSet: 공종(레이어)별 재질/메시 묶음. opacity 하나로 강조/디밍/숨김 제어.
 * 모든 재질은 transparent=true 로 고정(프로그램 재컴파일 없음), opacity·depthWrite만 변경.
 */
export class LayerSet {
  constructor(scene) {
    this.scene = scene;
    this.layers = {};
  }
  layer(key) {
    if (!this.layers[key]) {
      const g = new THREE.Group();
      g.name = key;
      this.scene.add(g);
      this.layers[key] = { key, group: g, mats: [], meshes: [], value: -1, glow: 0 };
    }
    return this.layers[key];
  }
  /**
   * 레이어 재질 생성. 고품질(데스크톱)은 MeshStandardMaterial(+환경맵), 저품질(모바일)은 MeshLambertMaterial.
   * opts.ao = true 이면 층 경계 AO 셰이더(접지·천장 근처 음영)를 주입합니다.
   */
  material(key, params = {}, Type = null, opts = {}) {
    const T = Type || this.Std || THREE.MeshLambertMaterial;
    const p = { transparent: true, ...params };
    if (T === THREE.MeshStandardMaterial) {
      p.roughness ??= 0.62; p.metalness ??= 0.12; p.envMapIntensity ??= 0.55;
    } else { delete p.roughness; delete p.metalness; delete p.envMapIntensity; }
    if (T === THREE.MeshBasicMaterial) delete p.emissive;
    const m = new T(p);
    m.userData.baseOpacity = params.opacity ?? 1;
    m.userData.baseEmissive = m.emissive ? m.emissive.clone() : null;
    if (opts.ao !== false && T !== THREE.MeshBasicMaterial) applyAO(m);
    this.layer(key).mats.push(m);
    return m;
  }
  add(key, obj) {
    if (!obj) return obj;
    const L = this.layer(key);
    L.group.add(obj);
    obj.traverse?.((o) => { if (o.isMesh) L.meshes.push(o); });
    return obj;
  }
  /** 레이어 불투명도 적용 */
  set(key, v, glow = 0) {
    const L = this.layers[key];
    if (!L) return;
    if (Math.abs(L.value - v) < 1e-4 && Math.abs(L.glow - glow) < 1e-4) return false;
    L.value = v; L.glow = glow;
    const solid = v > 0.55;
    for (const m of L.mats) {
      m.opacity = m.userData.baseOpacity * v;
      m.depthWrite = solid && m.userData.baseOpacity > 0.9;
      if (m.emissive && m.userData.baseEmissive) {
        m.emissive.copy(m.userData.baseEmissive).addScalar(glow);
      }
    }
    L.group.visible = v > 0.012;
    for (const o of L.meshes) {
      o.renderOrder = solid ? (o.userData.renderOrder ?? 0) : 5;
      o.castShadow = !!o.userData.caster && solid;
    }
    return true;
  }
}

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

/* ───────── 저비용 AO: 각 층 바닥 위(접지부)와 천장 아래(보·데크 접합부)를 어둡게 ───────── */
export const AO_UNIFORMS = { uLevels: { value: new Array(8).fill(-999) }, uAOStrength: { value: 0.36 } };
export function setAOLevels(levels, strength) {
  const arr = new Array(8).fill(-999);
  levels.slice(0, 8).forEach((v, i) => { arr[i] = v; });
  AO_UNIFORMS.uLevels.value = arr;
  AO_UNIFORMS.uAOStrength.value = strength;
}
export function applyAO(m) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLevels = AO_UNIFORMS.uLevels;
    sh.uniforms.uAOStrength = AO_UNIFORMS.uAOStrength;
    sh.vertexShader = 'varying float vHqY;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 hqWP = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        hqWP = instanceMatrix * hqWP;
      #endif
      vHqY = (modelMatrix * hqWP).y;`);
    sh.fragmentShader = 'varying float vHqY;\nuniform float uLevels[8];\nuniform float uAOStrength;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float hqA = 100.0, hqB = 100.0;
      for (int i = 0; i < 8; i++) { float d = vHqY - uLevels[i]; if (d >= -0.02) hqA = min(hqA, d); else hqB = min(hqB, -d); }
      float hqAO = 1.0 - uAOStrength * (1.0 - smoothstep(0.0, 1.5, hqA)) - uAOStrength * 0.55 * (1.0 - smoothstep(0.15, 1.1, hqB));
      diffuseColor.rgb *= clamp(hqAO, 0.5, 1.0);`);
  };
  m.customProgramCacheKey = () => 'hq-ao';
}
