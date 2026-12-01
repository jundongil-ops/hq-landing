/**
 * ui.js — HTML 오버레이: 진행률, 단계 카드/도트/메뉴, 인스펙터 콜아웃(3D 앵커 + 리더 라인), CI 로딩
 */
import * as THREE from 'three';
import { STAGES, BRAND, TRADE_COLORS } from './config.js';

/* ───────── 검사 콜아웃 데이터 (토크·기준값은 예시이며 실제 설계 사양으로 교체) ───────── */
export const CALLOUTS = {
  flange: {
    anchor: 'flange',
    kicker: 'LINE No.1 · INSPECTION 01 · FLANGE JOINT',
    title: '1번 배관 · 플랜지 연결부 검사',
    tag: 'Line No.1 (CWS) · FJ-01 · DN600 (24") · ASME B16.47 Class 150 · WN',
    rows: [
      { k: '면 형태 (Face Type)', v: 'RF — Raised Face', chips: [['FF', false], ['RF', true]] },
      { k: '가스켓 (Gasket)', v: 'EPDM 3t · Ring(IBC) Type — 적용 확인' },
      { k: '볼트 (Stud Bolt)', v: 'ASTM A193 Gr.B7 · 1-1/4"-8UN × 20EA' },
      { k: '너트 (Nut)', v: 'ASTM A194 Gr.2H Heavy Hex × 40EA' },
      { k: '체결 토크 (Bolt Torque) · 예시값', v: '450 N·m  /  332 ft-lbs' },
      { k: '체결 방법', v: '크로스(Star) 패턴 3단계 30% → 60% → 100%' },
    ],
    note: '※ 토크값은 예시입니다. 실제 값은 설계 사양·가스켓 제조사 권장값·윤활 조건(K-factor)에 따릅니다.',
    pins: [['gasket', 'EPDM Gasket'], ['bolt', 'B7 / 2H']],
  },
  weld: {
    anchor: 'weld',
    kicker: 'LINE No.1 · INSPECTION 02 · WELD JOINT',
    title: '1번 배관 · 용접부 육안검사 (VT)',
    tag: 'Line No.1 (CWS) · W-01 · ASME B31.3 Normal Fluid Service · GTAW+SMAW',
    rows: [
      { k: '균열 (Crack)', v: '없음 — 허용 안 됨 기준 충족' },
      { k: '융합 불량 / 용입 부족 (LOF / IP)', v: '없음' },
      { k: '언더컷 (Undercut)', v: '0.3 mm  ≤  1.0 mm (& ≤ Tw/4)' },
      { k: '표면 기공 (Surface Porosity)', v: '허용 기준 이내' },
      { k: '덧살 높이 (Reinforcement)', v: '2.1 mm  ≤  3.0 mm (Tw 9.5 mm)' },
      { k: '검사원 (Inspector)', v: 'AWS CWI · VT 100% 실시' },
    ],
    note: '※ 판정 기준: ASME B31.3 Table 341.3.2 (Normal Fluid Service). 수치는 예시입니다.',
    pins: [],
  },
  support: {
    anchor: 'support',
    kicker: 'LINE No.1 · INSPECTION 03 · PIPE SUPPORT',
    title: '1번 배관 · 서포트 설치기준',
    tag: 'Line No.1 (CWS) · PS-07 · T-Shoe + Lateral Guide · 시방서 횡주배관 SUPPORT SPAN 7.0 m (600A)',
    rows: [
      { k: '지지 간격 (Span)', v: '7.0 m  — 시방서 횡주배관 SUPPORT SPAN (600A / DN600)' },
      { k: '서포트 형식 (Type)', v: '슈(Shoe) T형 용접 + 가이드(Guide)' },
      { k: '가이드 간극 (Gap)', v: '3 mm (설계 3 ± 1 mm)' },
      { k: '슬라이드 패드', v: 'PTFE 패드 설치 · 이탈 없음' },
      { k: '고정 상태 (Anchorage)', v: '앵커볼트 M20 × 4 체결 · 토크 마킹' },
      { k: '수직도 / 레벨', v: '1/500 이내 · 슈 접촉 양호' },
    ],
    note: '※ Line No.1(CWS 600A)에 시방서 횡주배관 SUPPORT SPAN 7.0 m를 적용했습니다. 아래 표의 굴절부 계산용 간격은 굴절부 산정 자료로만 사용합니다.',
    extra: `
      <div class="ins-criteria">
        <h4>지지간격 기준</h4>
        <p class="hint">※ 아래표의 수평관 지지간격은 배관 굴절부의 지지간격 산정을 위한 자료로만 사용 할 것. 20A·65A는 시방 정정값(3.0 / 4.0)을 적용합니다.</p>
        <div class="ins-span-wrap">
          <table class="ins-span">
            <thead>
              <tr>
                <th>SIZE</th>
                <th>시방서 횡주배관<br/>SUPPORT SPAN (m)</th>
                <th>배관 굴절부 지지간격<br/>계산용 수평관 지지간격 (m)</th>
                <th>SIZE</th>
                <th>시방서 횡주배관<br/>SUPPORT SPAN (m)</th>
                <th>배관 굴절부 지지간격<br/>계산용 수평관 지지간격 (m)</th>
              </tr>
            </thead>
            <tbody>
              <tr><td class="sz">15A</td><td>2.5</td><td>2.5</td><td class="sz">550A</td><td rowspan="10">7.0</td><td>10.5</td></tr>
              <tr><td class="sz">20A</td><td>3.0</td><td>3.0</td><td class="sz" data-hi="1">600A</td><td data-hi="1">11.0</td></tr>
              <tr><td class="sz">25A</td><td>3.0</td><td>3.0</td><td class="sz">650A</td><td>11.0</td></tr>
              <tr><td class="sz">32A</td><td>3.0</td><td>3.0</td><td class="sz">700A</td><td>11.5</td></tr>
              <tr><td class="sz">40A</td><td>3.5</td><td>3.5</td><td class="sz">750A</td><td>11.5</td></tr>
              <tr><td class="sz">50A</td><td>4.0</td><td>4.0</td><td class="sz">800A</td><td>12.0</td></tr>
              <tr><td class="sz">65A</td><td>4.0</td><td>4.0</td><td class="sz">850A</td><td>12.5</td></tr>
              <tr><td class="sz">80A</td><td>5.0</td><td>5.0</td><td class="sz">900A</td><td>13.0</td></tr>
              <tr><td class="sz">100A</td><td>5.0</td><td>5.0</td><td class="sz">1000A</td><td>13.5</td></tr>
              <tr><td class="sz">125A</td><td>6.0</td><td>6.0</td><td class="sz">1100A</td><td>14.0</td></tr>
              <tr><td class="sz">150A</td><td>6.0</td><td>6.0</td><td class="sz">1200A</td><td class="blank">—</td><td>15.0</td></tr>
              <tr><td class="sz">200A</td><td rowspan="7">7.0</td><td>7.0</td><td class="sz">1300A</td><td class="blank">—</td><td>15.5</td></tr>
              <tr><td class="sz">250A</td><td>7.5</td><td class="sz">1350A</td><td class="blank">—</td><td>15.5</td></tr>
              <tr><td class="sz">300A</td><td>8.0</td><td class="sz">1500A</td><td class="blank">—</td><td>16.0</td></tr>
              <tr><td class="sz">350A</td><td>9.0</td><td class="sz">1600A</td><td class="blank">—</td><td>16.0</td></tr>
              <tr><td class="sz">400A</td><td>9.0</td><td class="sz">1650A</td><td class="blank">—</td><td>16.5</td></tr>
              <tr><td class="sz">450A</td><td>9.5</td><td class="sz">1800A</td><td class="blank">—</td><td>18.0</td></tr>
              <tr><td class="sz">500A</td><td>10.0</td><td class="sz">2000A</td><td class="blank">—</td><td>18.5</td></tr>
            </tbody>
          </table>
        </div>
        <div class="ins-rules">
          <b>수평 배관 굴절부 지지 간격</b>
          <ul>
            <li><strong>L형</strong> — L1+L2 ≤ 수평관 지지간격의 70% 이하.<span class="sub">L1 or L2: 25A 이하 &lt; 800mm · 32A~40A &lt; 1,000mm · 50A 이상 &lt; L1+L2</span></li>
            <li><strong>ㄷ형</strong> — (2×L3)+L4 ≤ 수평관 지지간격의 90% 이하.<span class="sub">L3: 20A 이하 &lt; 600mm · 25A~40A &lt; 800mm · 50A 이상 &lt; (2×L3)+L4</span></li>
            <li><strong>Z형</strong> — L5+L6+L7 ≤ 수평관 지지간격의 90% 이하.<span class="sub">L5 or L7: 20A 이하 &lt; 600mm · 25A~40A &lt; 800mm · 50A 이상 &lt; L5+L6+L7</span></li>
          </ul>
          <b>수직 배관 굴절부 지지 간격</b>
          <ul>
            <li><strong>L형</strong> — L1 한도 (수직배관 Center 기준, 50A 이상 지지간격은 Elbow 용접선 기준).<span class="sub">40A 이하 &lt; 400mm · 50A~150A &lt; 600mm · 200A~600A &lt; 800mm · 650A~1000A &lt; 1,000mm · 1100A~1500A &lt; 1,200mm · 1600A 이상 &lt; 1,500mm</span><span class="sub">A/F 아래 격자보 주위배관 등 설치 여건, 간섭 등으로 L1 기준 초과 시 L2는 Anchor Type으로 서포트를 추가한다. (단, L1+L2 = 수평관 지지간격의 70% 이하). * Anchor Type: 수직/수평 변위를 고정할 수 있는 체결방식</span></li>
            <li><strong>Z형</strong> — L1+L2+L3 ≤ 수평관 지지간격의 70% 이하. L1 or L3 한도는 L형 L1과 동일 (50A 이상: Elbow 용접선 기준).</li>
            <li><strong>ㄷ형</strong> — L1+L4 ≤ 수평관 지지간격의 80% 이하 (단, L4만 있는 도해는 L1=0). L1 한도는 L형과 동일.<span class="sub">지지점이 없는 L4 수평구간은 응력/변위 검토를 통해 서포트 추가 여부를 결정한다.</span></li>
          </ul>
          <p class="hint" style="margin-top:8px">※ 650A 대구경 배관의 경우 Trunion을 제외한 천장,벽체지지의 경우, 부속 용접부와 간섭으로 지지간격 준수가 어려울 경우 현장 여건에 따라 시공상세도 승인 시 간격조정 가능.</p>
        </div>
      </div>`,
    pins: [['shoe', 'T-Shoe + PTFE'], ['base', 'Anchor M20×4']],
  },
};

export function stageIndexAt(p) {
  for (let i = STAGES.length - 1; i >= 0; i--) if (p >= STAGES[i].start) return i;
  return 0;
}

/** CI 이미지 로딩: 후보를 순서대로 시도, 첫 성공 경로를 사용 (법인CI.png → SVG 폴백) */
export function loadCI() {
  const tryLoad = (list) => new Promise((resolve) => {
    let i = 0;
    const next = () => {
      if (i >= list.length) return resolve(null);
      const url = encodeURI(list[i++]);
      const img = new Image();
      img.onload = () => resolve(url);
      img.onerror = next;
      img.src = url;
    };
    next();
  });
  tryLoad(BRAND.ciCandidates).then((u) => u && document.querySelectorAll('img[data-ci="light"]').forEach((el) => { el.src = u; }));
  tryLoad(BRAND.ciDarkCandidates).then((u) => u && document.querySelectorAll('img[data-ci="dark"]').forEach((el) => { el.src = u; }));
}

export class UI {
  constructor({ onJump }) {
    this.onJump = onJump;
    this.$ = (id) => document.getElementById(id);
    this.el = {
      pct: this.$('hudPct'), hudStage: this.$('hudStage'), fill: this.$('progressFill'),
      hero: this.$('hero'), card: this.$('stageCard'), num: this.$('scNum'), group: this.$('scGroup'),
      ko: this.$('scKo'), en: this.$('scEn'), desc: this.$('scDesc'),
      ins: this.$('inspector'), bar: this.$('scBar'), leaders: this.$('leaders'), pins: this.$('pins'), finale: this.$('finale'),
      dots: this.$('dots'), menu: this.$('stageMenu'), btnMenu: this.$('btnMenu'), lineTag: this.$('lineTag'),
    };
    this.stage = -1;
    this.callout = null;
    this.buildNav();
    this._v = new THREE.Vector3();
  }

  buildNav() {
    const { dots, menu, btnMenu } = this.el;
    let lastGroup = null;
    STAGES.forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `${i + 1}. ${s.ko} (${s.en})`);
      b.innerHTML = `<span>${String(i + 1).padStart(2, '0')} ${s.ko}</span>`;
      if (lastGroup && lastGroup !== s.group) b.classList.add('sep');
      const tc = s.trade && TRADE_COLORS[s.trade];
      if (tc) { b.classList.add('trade'); b.style.setProperty('--trade', tc); }
      b.addEventListener('click', () => this.onJump(i));
      dots.appendChild(b);
      if (lastGroup !== s.group) { const h = document.createElement('h4'); h.textContent = s.group; menu.appendChild(h); }
      const m = document.createElement('button');
      m.type = 'button';
      m.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b><span>${s.ko} <small>${s.en}</small></span>`;
      if (tc) { m.classList.add('trade'); m.style.setProperty('--trade', tc); }
      m.addEventListener('click', () => { this.onJump(i); this.toggleMenu(false); });
      menu.appendChild(m);
      lastGroup = s.group;
    });
    btnMenu.addEventListener('click', () => this.toggleMenu());
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.toggleMenu(false); });
    document.addEventListener('click', (e) => {
      if (!menu.hidden && !menu.contains(e.target) && !btnMenu.contains(e.target)) this.toggleMenu(false);
    });
  }
  toggleMenu(force) {
    const open = force ?? this.el.menu.hidden;
    this.el.menu.hidden = !open;
    this.el.btnMenu.setAttribute('aria-expanded', String(open));
  }

  renderInspector(key) {
    const c = CALLOUTS[key];
    const ins = this.el.ins;
    ins.classList.toggle('has-criteria', !!c.extra);
    ins.innerHTML = `
      <div class="ins-head"><div><div class="ins-kicker">${c.kicker}</div><h3 class="ins-title">${c.title}</h3></div><span class="pass">PASS</span></div>
      <p class="ins-tag">${c.tag}</p>
      <ul class="ins-rows">${c.rows.map((r, i) => `
        <li style="--i:${i}"><span class="k">${r.k}</span><span class="v">${r.v}${r.chips ? `<span class="chips">${r.chips.map(([t, on]) => `<span class="chip${on ? ' on' : ''}">${t}</span>`).join('')}</span>` : ''}</span><span class="ok" aria-label="적합">✓</span></li>`).join('')}
      </ul>
      <p class="ins-note">${c.note}</p>
      ${c.extra || ''}`;
    this.el.pins.innerHTML = c.pins.map(([, t]) => `<div class="pin">${t}</div>`).join('');
    // 리더 라인 요소는 1회 생성 후 매 프레임 속성만 갱신 (CSS 드로잉 애니메이션 유지)
    this.el.leaders.innerHTML = '<path class="shadow"/><path class="line"/><circle class="ring" r="10"/><circle class="dot" r="5"/>';
    const [sh, ln, ring, dot] = this.el.leaders.children;
    this.lead = { sh, ln, ring, dot };
  }

  update(p, camera, anchors, size) {
    const { el } = this;
    const pct = Math.round(p * 100);
    el.pct.textContent = `${pct}%`;
    el.fill.style.width = `${(p * 100).toFixed(2)}%`;
    const si = stageIndexAt(p);
    const s = STAGES[si];
    if (si !== this.stage) {
      this.stage = si;
      el.num.textContent = `${String(si + 1).padStart(2, '0')} / ${STAGES.length}`;
      el.group.textContent = s.group;
      el.ko.textContent = s.ko; el.en.textContent = s.en; el.desc.textContent = s.desc;
      el.hudStage.textContent = `${s.ko} · ${s.en}`;
      const tc = s.trade && TRADE_COLORS[s.trade];
      el.card.classList.toggle('trade-tint', !!tc);
      if (tc) el.card.style.setProperty('--trade', tc);
      else el.card.style.removeProperty('--trade');
      el.card.classList.remove('swap'); void el.card.offsetWidth; el.card.classList.add('swap');
      [...el.dots.children].forEach((d, i) => { d.classList.toggle('on', i === si); d.classList.toggle('done', i < si); });
      [...el.menu.querySelectorAll('button')].forEach((d, i) => d.classList.toggle('on', i === si));
    }
    el.bar.style.width = `${(Math.min(1, Math.max(0, (p - s.start) / (s.end - s.start))) * 100).toFixed(1)}%`;
    el.hero.classList.toggle('is-hidden', p > 0.028);
    const fin = p > 0.975;
    el.finale.classList.toggle('show', fin);
    el.finale.setAttribute('aria-hidden', String(!fin));
    el.card.classList.toggle('is-hidden', p < 0.028 || fin);

    // ── 인스펙터 콜아웃
    const ck = s.callout && (p > s.start + 0.006 && p < s.end - 0.004) ? s.callout : null;
    if (ck !== this.callout) {
      this.callout = ck;
      if (ck) { this.renderInspector(ck); el.ins.hidden = false; el.ins.classList.add('fade'); requestAnimationFrame(() => el.ins.classList.remove('fade')); }
      else { el.ins.hidden = true; el.leaders.innerHTML = ''; el.pins.innerHTML = ''; this.lead = null; }
      el.card.classList.toggle('with-ins', !!ck);
    }
    if (ck) this.drawLeaders(CALLOUTS[ck], camera, anchors, size);

    // ── '1번 배관 / Line No.1' 플로팅 태그: 복귀·검사 구간(s.line1)에서만 표시. 오프닝·건물 진입에서는 숨김.
    let best = null;
    if (s.line1 && anchors.line1) {
      let bd = 1e9;
      for (const a of anchors.line1) {
        const q = this.project(a, camera, size);
        const nx = q.x / size.w - 0.5, ny = q.y / size.h - 0.5;
        if (!q.ok || Math.abs(nx) > 0.42 || ny < -0.38 || ny > 0.3) continue;
        const dd = nx * nx + ny * ny;
        if (dd < bd) { bd = dd; best = q; }
      }
    }
    el.lineTag.classList.toggle('show', !!best);
    if (best) el.lineTag.style.transform = `translate(${best.x.toFixed(1)}px, ${best.y.toFixed(1)}px) translate(-50%, -100%)`;
  }

  project(v3, camera, size) {
    const v = this._v.copy(v3).project(camera);
    return { x: (v.x * 0.5 + 0.5) * size.w, y: (-v.y * 0.5 + 0.5) * size.h, ok: v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2 };
  }

  drawLeaders(c, camera, anchors, size) {
    const a = this.project(anchors[c.anchor], camera, size);
    const r = this.el.ins.getBoundingClientRect();
    let d = '';
    if (a.ok) {
      const mobile = size.w <= 900;
      let px, py, mid;
      if (mobile) {
        px = Math.min(Math.max(a.x, r.left + 30), r.right - 30); py = r.top;
        d = `M${a.x},${a.y} L${a.x},${(a.y + py) / 2} L${px},${(a.y + py) / 2} L${px},${py}`;
      } else {
        px = r.left; py = Math.min(Math.max(a.y, r.top + 40), r.top + 90);
        mid = a.x + (px - a.x) * 0.55;
        d = `M${a.x},${a.y} L${mid},${a.y} L${mid + Math.abs(py - a.y) * 0.0},${py} L${px},${py}`;
      }
    }
    const L = this.lead;
    if (L) {
      this.el.leaders.style.opacity = a.ok ? 1 : 0;
      if (a.ok) {
        L.sh.setAttribute('d', d); L.ln.setAttribute('d', d);
        for (const c2 of [L.ring, L.dot]) { c2.setAttribute('cx', a.x); c2.setAttribute('cy', a.y); }
      }
    }
    const pins = this.el.pins.children;
    c.pins.forEach(([key], i) => {
      const q = this.project(anchors[key], camera, size);
      const pin = pins[i];
      if (!pin) return;
      pin.style.opacity = q.ok ? 1 : 0;
      pin.style.transform = `translate(${q.x + 10}px, ${q.y}px) translateY(-50%)`;
    });
  }
}
