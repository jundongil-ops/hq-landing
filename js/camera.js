/**
 * camera.js — CatmullRomCurve3 기반 카메라 리그
 * pos / target 두 개의 곡선을 키프레임으로 생성하고, 스크롤 진행률 p 를
 * "키프레임 구간 → 곡선 파라미터"로 정확히 매핑합니다. (키프레임 p 에서 정확히 해당 지점 통과)
 */
import * as THREE from 'three';

export class CameraRig {
  constructor(keys) {
    this.keys = [...keys].sort((a, b) => a.p - b.p);
    const V = (a) => new THREE.Vector3(...a);
    this.posCurve = new THREE.CatmullRomCurve3(this.keys.map((k) => V(k.pos)), false, 'centripetal');
    this.tgtCurve = new THREE.CatmullRomCurve3(this.keys.map((k) => V(k.target)), false, 'centripetal');
    this.n = this.keys.length;
  }
  /** 구간 내 이징: 선형 + smootherstep 혼합 (키프레임에서 부드럽게 감속·가속) */
  static ease(u) { const s = u * u * u * (u * (u * 6 - 15) + 10); return u * 0.35 + s * 0.65; } // smootherstep 기반 시네마틱 이징
  sample(p, outPos, outTgt) {
    const K = this.keys;
    if (p <= K[0].p) { this.posCurve.getPoint(0, outPos); this.tgtCurve.getPoint(0, outTgt); return K[0].fov ?? 45; }
    if (p >= K[this.n - 1].p) { this.posCurve.getPoint(1, outPos); this.tgtCurve.getPoint(1, outTgt); return K[this.n - 1].fov ?? 45; }
    let i = 0;
    while (i < this.n - 2 && p > K[i + 1].p) i++;
    const u = CameraRig.ease((p - K[i].p) / (K[i + 1].p - K[i].p));
    const t = (i + u) / (this.n - 1);
    this.posCurve.getPoint(t, outPos);
    this.tgtCurve.getPoint(t, outTgt);
    const f0 = K[i].fov ?? 45, f1 = K[i + 1].fov ?? 45;
    return f0 + (f1 - f0) * u;
  }
}
