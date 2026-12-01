/**
 * HQ Landing — 단일 설정 파일 (Single source of truth)
 * ------------------------------------------------------------
 *  - BRAND    : 브랜드 컬러 / CI 이미지 경로
 *  - BUILDING : 건물 비례(그리드·층고)와 색상  → building.js / systems.js 가 이 값으로 생성
 *  - STAGES   : 스크롤 진행률(0~1) 구간별 스테이지 정의 + 오버레이 문구 + 레이어 가시성 프리셋
 *  - CAMERA_KEYS : 카메라 키프레임 (p: 진행률, pos: 카메라 위치, target: 바라보는 점, fov)
 *  - QUALITY  : 성능 관련 옵션
 * 좌표계: X = 건물 길이 방향(50m), Z = 폭 방향(20m), Y = 높이. 원점 = 건물 바닥 중앙.
 */

export const BRAND = {
  red: '#E31B23',
  black: '#0B0B0C',
  white: '#FFFFFF',
  // CI 이미지 우선순위: 첫 번째로 로드에 성공한 파일을 사용합니다.
  ciCandidates: ['assets/ci/법인CI.png', 'assets/ci/hq-ci.png', 'assets/ci/hq-ci.svg'],
  ciDarkCandidates: ['assets/ci/hq-ci-white.svg'], // 어두운 배경(푸터)용 반전 CI
};

export const BUILDING = {
  bayX: 5, baysX: 14,           // 길이 방향 5m × 14베이 = 70m
  bayZ: 5, baysZ: 6,            // 폭 방향 5m × 6베이 = 30m (폭:길이 ≈ 1:2.3)
  levels: [0, 5.5, 10, 14.5, 19, 23.5, 28, 32.5], // 바닥 + 6개 중간층 + 지붕(마지막 값) = 7개 층
  column: { w: 0.42, d: 0.42 },
  beam: { w: 0.26, d: 0.5 },
  deckThickness: 0.14,
  colors: {
    sky: ['#5C88CF', '#8DB0E6'],
    ground: '#F2F4F5',
    groundLine: '#3A3F45',
    steel: '#8C929A',
    primary: '#683A92',          // 주요 기둥(보라)
    deck: '#B4BBC4',
    slab: '#D9DDE1',
    enclosure: '#F5F6F7',
    louver: '#9AA3AD',
    tray: '#9AA0A6',
    panel: '#B4BAC1',
    panelFace: '#5E666F',
    fire: '#D7262E',
    telecom: '#18A99B',          // 제어 케이블 트레이(계장/통신 겸용)
    control: '#2F3A46',
    hmi: '#39C6FF',
    ceilingGrid: '#C9CFD6',
    ceilingPanel: '#F4F6F8',
    ffu: '#E3E8EE',
    ffuFace: '#DDF3FF',
    dccFrame: '#7D8894',
    dccCoil: '#B87333',
    dccFin: '#C8D1DA',
    instrument: '#FFC000',
    duct: '#F4F5F6',
    mau: '#F7F8F9',
    fan: '#4B525A',
    pipes: { orange: '#ED7D31', blue: '#2E75B6', green: '#388E3C', yellow: '#FFC000', red: '#C62828', purple: '#7B3FA0' },
    vessel: '#1E88E5',
    pump: '#1565C0',
    mainPipe: '#2E75B6',
    flange: '#2A6AA6',
    bolt: '#4A4F55',
    gasket: '#151515',
    weld: '#A7ADB3',
    support: '#7E858D',
    tank: '#1E88E5',
    fluid: '#3FD0FF',
    flowSupply: '#38D6FF',       // 순환: 공급(Supply)
    flowReturn: '#FFB23F',       // 순환: 환수(Return)
    worker: { vest: '#FF7A00', helmet: '#FFFFFF', skin: '#E0B48C', pants: '#2C3440' },
  },
  // 검사 시퀀스 대상 메인 배관 (냉각수 CWS DN600)
  mainPipe: { y: 2.0, z: 2.5, r: 0.305, x0: -36, x1: 17 },
  flangeX: -7.5,
  weldX: -2.5,
  supportX: 0,
  supportSpacing: 5,
  tank: { x: 22.5, z: -7.5, r: 1.75, h: 4.0 },
  // 순환 배관망: 공급 입상관(탱크 옆) / 환수 하강관(서측 끝) — 탱크 → 펌프 → 입상관 → 층별 헤더 → 분기 → 하강관 → 1번 배관 → 탱크
  loop: { riserX: 24.6, riserZ: -4.2, pumpZ: -4.2, downX: -34.0 },
  // 시스템실링(클린룸 천장) / DCC 설치 구역 (최상층, 서측 구역 — 수직 상승 카메라 경로와 분리)
  cleanZone: { x0: -33, x1: 8, z0: -11.5, z1: 11.5 },
};

/* 레이어 가시성 프리셋 (0 = 숨김, 1 = 완전 표시). 값은 시간 기반으로 부드럽게 보간됩니다. */
const ALL = { steel: 1, electrical: 1, fire: 1, control: 1, hvac: 1, piping: 1, ceiling: 1, dcc: 1, arch: 1, mainPipe: 1, fluid: 0, net: 0, tank: 1, workers: 1 };
const tradeVis = (t) => ({
  steel: t === 'steel' ? 1 : 0.16, electrical: 0.05, fire: 0.04, control: 0.05, hvac: 0.05, piping: 0.035, ceiling: 0.05, dcc: 0.05,
  arch: 0.08, mainPipe: t === 'piping' ? 1 : 0.06, fluid: 0, net: 0, tank: t === 'piping' ? 1 : 0.06, workers: 0, [t]: 1,
});
const INSPECT = { steel: 0.5, electrical: 0.14, fire: 0.14, control: 0.14, hvac: 0.14, piping: 0.5, ceiling: 0.1, dcc: 0.12, arch: 0.12, mainPipe: 1, fluid: 0, net: 0, tank: 0.5, workers: 1 };
const XRAY = { steel: 0.14, electrical: 0.04, fire: 0.04, control: 0.04, hvac: 0.04, piping: 0.07, ceiling: 0.04, dcc: 0.05, arch: 0.05, mainPipe: 0.22, fluid: 1, net: 0, tank: 0.55, workers: 0.2 };
const RECIRC = { steel: 0.2, electrical: 0.03, fire: 0.03, control: 0.03, hvac: 0.05, piping: 0.06, ceiling: 0.05, dcc: 0.08, arch: 0.07, mainPipe: 0.12, fluid: 0, net: 1, tank: 0.85, workers: 0 };

export const STAGES = [
  { id: 'overview', group: '오프닝', start: 0.00, end: 0.04, ko: '전체 조망', en: 'Overview', vis: ALL,
    desc: '다층 철골 플랜트의 전경입니다. 스크롤을 내리면 HQ의 시공·품질 스토리가 시작됩니다.' },
  { id: 'side', group: '오프닝', start: 0.04, end: 0.09, ko: '측면', en: 'Side View', vis: ALL,
    desc: '7개 층, 70m × 30m 개방형 철골 프레임. 기둥·보 그리드와 측면 설비실을 확인합니다.' },
  { id: 'top', group: '오프닝', start: 0.09, end: 0.14, ko: '상공', en: 'Top / Aerial View', vis: ALL,
    desc: '지붕 위 외조기(MAU) 2열과 대구경 배관 라인 — 상공에서 배치를 한눈에.' },
  { id: 'front', group: '오프닝', start: 0.14, end: 0.18, ko: '정면', en: 'Front View', vis: ALL,
    desc: '정면 입면. 이제 건물 내부로 진입합니다.' },
  { id: 'enter', line1: true, group: '오프닝', start: 0.18, end: 0.22, ko: '건물 진입', en: 'Interior', vis: ALL,
    desc: '1층 설비 통로로 진입 — 1번 배관(Line No.1)과 펌프, 저장 탱크가 늘어선 공간.' },

  { id: 'piping', line1: true, group: '공종', trade: 'piping', start: 0.22, end: 0.265, ko: '배관', en: 'Piping', vis: tradeVis('piping'),
    desc: '6개 층 다단 배관 랙 · 입상관 · 분기관 · 밸브. 1층 1번 배관(Line No.1, 냉각수 DN600)이 주배관입니다.' },
  { id: 'fire', group: '공종', trade: 'fire', start: 0.265, end: 0.31, ko: '소방', en: 'Fire Protection', vis: tradeVis('fire'),
    desc: '층별 스프링클러 메인·가지배관과 헤드, 소화전 및 소방 입상관.' },
  { id: 'hvac', group: '공종', trade: 'hvac', start: 0.31, end: 0.355, ko: '외조기', en: 'Make-up Air Unit / HVAC', vis: tradeVis('hvac'),
    desc: '지붕 외조기(MAU) 28대와 상부층을 관통하는 대형 덕트 계통.' },
  { id: 'steel', group: '공종', trade: 'steel', start: 0.355, end: 0.40, ko: '철골', en: 'Structural Steel', vis: tradeVis('steel'),
    desc: 'H형강 기둥·보·가새·데크 — 구조 정밀도 관리, 고장력 볼트 체결 검사.' },
  { id: 'electrical', group: '공종', trade: 'electrical', start: 0.40, end: 0.445, ko: '전기', en: 'Electrical', vis: tradeVis('electrical'),
    desc: '래더형 케이블 트레이와 수배전반(MCC/Panel) 라인업, 변압기.' },
  { id: 'control', group: '공종', trade: 'control', start: 0.445, end: 0.49, ko: '제어', en: 'Control / Instrumentation', vis: tradeVis('control'),
    desc: 'PLC·DDC 제어반과 HMI, 제어·통신 케이블 트레이, 현장 계기(센서·트랜스미터).' },
  { id: 'ceiling', group: '공종', trade: 'ceiling', start: 0.49, end: 0.535, ko: '시스템실링', en: 'System Ceiling', vis: tradeVis('ceiling'),
    desc: '최상층 클린룸 시스템실링 — 그리드 바 위에 FFU(Fan Filter Unit) 모듈과 블랭크 패널을 배치.' },
  { id: 'dcc', group: '공종', trade: 'dcc', start: 0.535, end: 0.58, ko: 'DCC', en: 'Dry Cooling Coil', vis: tradeVis('dcc'),
    desc: '천장 하부 리턴 구간의 DCC(Dry Cooling Coil) 모듈 — 냉수 공급·환수 헤더로 연결.' },

  { id: 'approach', line1: true, group: '1번 배관 검사', start: 0.58, end: 0.61, ko: '1번 배관 접근', en: 'Line No.1', vis: INSPECT,
    desc: '다시 1번 배관(Line No.1 · 냉각수 CWS DN600)으로 돌아와 근접 검사를 시작합니다.' },
  { id: 'flange', group: '1번 배관 검사', start: 0.61, end: 0.66, ko: '플랜지 연결부', en: 'Line No.1 · Flange Joint', vis: INSPECT, callout: 'flange',
    desc: '면 형태 · 가스켓 · 볼트/너트 사양 및 체결 토크를 확인합니다.' },
  { id: 'weld', group: '1번 배관 검사', start: 0.66, end: 0.71, ko: '용접부', en: 'Line No.1 · Weld Joint', vis: INSPECT, callout: 'weld',
    desc: 'ASME B31.3 기준, CWI 육안검사(VT) 항목별 판정.' },
  { id: 'support', group: '1번 배관 검사', start: 0.71, end: 0.76, ko: '배관 서포트', en: 'Line No.1 · Pipe Support', vis: INSPECT, callout: 'support',
    desc: '지지 간격 · 서포트 형식 · 고정 상태 등 설치기준 준수 여부.' },

  { id: 'zoomout', line1: true, group: '유체 순환', start: 0.76, end: 0.79, ko: '현장 스케일', en: 'Site Scale', vis: { ...ALL, electrical: 0.25, fire: 0.25, control: 0.25, hvac: 0.25, piping: 0.45, ceiling: 0.3, dcc: 0.3, arch: 0.3 },
    desc: '1번 배관과 주변 설비, 작업자 스케일로 시야를 넓힙니다.' },
  { id: 'inpipe', line1: true, group: '유체 순환', start: 0.79, end: 0.83, ko: '1번 배관 내부', en: 'Inside Line No.1', vis: { ...XRAY, mainPipe: 0.45, steel: 0.2 },
    desc: '1번 배관 내부로 진입 — 냉각수가 흐르기 시작합니다.' },
  { id: 'flow', line1: true, group: '유체 순환', start: 0.83, end: 0.87, ko: '유체 흐름', en: 'Fluid Flow · X-ray', vis: XRAY,
    desc: '건물 투시 뷰에서 유체가 1번 배관을 따라 기계실로 이동합니다.' },
  { id: 'tank', group: '유체 순환', start: 0.87, end: 0.90, ko: '기계실 탱크', en: 'Mechanical Room Tank', vis: { ...XRAY, tank: 0.7 },
    desc: '유체가 기계실 탱크에 도달 — 펌프가 가동됩니다.' },
  { id: 'recirc', group: '유체 순환', start: 0.90, end: 0.955, ko: '전체 배관 순환', en: 'Closed-Loop Recirculation', vis: RECIRC,
    desc: '탱크 → 펌프 → 공급 입상관 → 층별 헤더 → 분기 → 환수 하강관 → 1번 배관 → 탱크. 전체 배관망이 하나의 루프로 순환합니다.' },
  { id: 'finale', group: '엔딩', start: 0.955, end: 1.00, ko: 'High Quality', en: 'HQ', vis: { ...RECIRC, steel: 0.32, arch: 0.12, hvac: 0.12, tank: 0.9 },
    desc: 'High-Quality of Hi-Tech, all partner all win-win' },
];

/* 카메라 키프레임. CatmullRomCurve3(centripetal)로 pos/target 두 경로를 만들고,
   진행률 p를 키프레임 구간에 정확히 매핑합니다(키프레임 p 지점에서 정확히 해당 pos를 지남). */
export const CAMERA_KEYS = [
  // ── 오프닝: 전체 조망 (건물이 화면 우측에 오도록 target 을 좌측으로 오프셋)
  { p: 0.000, pos: [-84, 56, -86], target: [15, 11, -15], fov: 42 },
  { p: 0.030, pos: [-92, 50, -78], target: [14, 11, -16], fov: 42 },
  // ── 측면
  { p: 0.060, pos: [-104, 20, 18], target: [0, 14, 0], fov: 42 },
  { p: 0.082, pos: [-98, 32, -16], target: [0, 15, 0], fov: 42 },
  // ── 상공 (평면 뷰에서 약 180° 회전)
  { p: 0.102, pos: [-3.0, 128, 2.0], target: [0, 0, 0], fov: 44 },
  { p: 0.115, pos: [-0.6, 128, 3.6], target: [0, 0, 0], fov: 44 },
  { p: 0.127, pos: [2.6, 128, 2.4], target: [0, 0, 0], fov: 44 },
  { p: 0.137, pos: [3.0, 128, -2.0], target: [0, 0, 0], fov: 44 },
  // ── 정면
  { p: 0.160, pos: [6, 18, -92], target: [0, 13, 0], fov: 42 },
  { p: 0.176, pos: [-3, 7, -52], target: [-2.5, 5, 0], fov: 46 },
  // ── 건물 진입
  { p: 0.196, pos: [-2.5, 2.5, -21], target: [-2.5, 2.3, 0], fov: 55 },
  { p: 0.214, pos: [-6, 3.2, -4], target: [-22, 2.6, 2.5], fov: 60 },
  // ── 공종 하이라이트 (배관 → 소방 → 외조기 → 철골 → 전기 → 제어 → 시스템실링 → DCC)
  { p: 0.232, pos: [-31, 6.8, -8.0], target: [-2, 6.2, 4.0], fov: 64 },     // 배관 (1층 1번 배관 + 다단 랙)
  { p: 0.258, pos: [-27, 8.2, -7.6], target: [2, 7.6, 4.5], fov: 64 },
  { p: 0.277, pos: [-24, 12.4, -9.0], target: [2, 10.5, 3], fov: 62 },     // 소방
  { p: 0.303, pos: [-21, 12.8, -8.8], target: [5, 11.5, 3], fov: 62 },
  { p: 0.322, pos: [-52, 48, -34], target: [2, 30, 0], fov: 50 },          // 외조기 (지붕)
  { p: 0.348, pos: [-40, 50, -40], target: [8, 30, 0], fov: 50 },
  { p: 0.367, pos: [-21, 7.8, -8.2], target: [4, 12, 4], fov: 62 },        // 철골
  { p: 0.393, pos: [-17.5, 8.4, -7.8], target: [6, 13, 4], fov: 62 },
  { p: 0.412, pos: [-5.4, 2.15, -7.75], target: [-20, 1.3, -7.75], fov: 62 }, // 전기 (수배전반 통로)
  { p: 0.438, pos: [-6.8, 2.05, -7.7], target: [-21, 1.5, -7.9], fov: 62 },
  { p: 0.457, pos: [-2.4, 8.3, -4.4], target: [6.0, 6.5, -12.0], fov: 58 },  // 제어 (제어반 + HMI)
  { p: 0.483, pos: [0.2, 8.3, -4.9], target: [8.0, 6.5, -12.2], fov: 58 },
  { p: 0.502, pos: [-28, 28.9, -9.5], target: [-6, 31.6, 2], fov: 66 },     // 시스템실링 (최상층에서 천장 올려다보기)
  { p: 0.528, pos: [-24, 28.8, -10.0], target: [-2, 31.4, 3], fov: 66 },
  { p: 0.547, pos: [-30, 30.2, 6.0], target: [-8, 29.4, 12.6], fov: 62 },   // DCC (리턴 구간 코일 뱅크)
  { p: 0.573, pos: [-27, 30.0, 5.6], target: [-4, 29.4, 12.6], fov: 62 },
  // ── 다시 1번 배관으로 → 근접 검사
  { p: 0.598, pos: [-14, 4.0, -1.0], target: [-7.5, 2.0, 2.5], fov: 52 },
  { p: 0.625, pos: [-8.9, 2.55, 0.85], target: [-7.5, 2.05, 2.5], fov: 45 }, // 플랜지
  { p: 0.652, pos: [-8.6, 2.45, 0.95], target: [-7.5, 2.0, 2.5], fov: 45 },
  { p: 0.678, pos: [-3.7, 2.5, 1.0], target: [-2.5, 2.0, 2.5], fov: 45 },   // 용접부
  { p: 0.703, pos: [-3.4, 2.4, 1.05], target: [-2.5, 2.0, 2.5], fov: 45 },
  { p: 0.727, pos: [-1.7, 2.1, 0.45], target: [0, 1.45, 2.5], fov: 48 },   // 서포트
  { p: 0.752, pos: [-1.4, 1.95, 0.55], target: [0, 1.4, 2.5], fov: 48 },
  // ── 줌아웃 (작업자 스케일)
  { p: 0.772, pos: [-13.5, 3.3, -1.2], target: [-3, 1.2, 3.2], fov: 58 },
  { p: 0.785, pos: [-17.5, 3.6, -1.5], target: [-6, 1.3, 3.0], fov: 58 },
  // ── 1번 배관 내부 진입 (직선 구간은 같은 축 위에 키를 여러 개 두어 곡선이 배관 밖으로 휘지 않게 함)
  { p: 0.800, pos: [-41, 3.0, 4.6], target: [-34, 2.0, 2.5], fov: 55 },
  { p: 0.810, pos: [-37.0, 2.17, 2.5], target: [-30, 2.03, 2.5], fov: 66 },
  { p: 0.816, pos: [-34.0, 2.17, 2.5], target: [-27, 2.03, 2.5], fov: 72 },
  { p: 0.823, pos: [-29.5, 2.17, 2.5], target: [-22.5, 2.03, 2.5], fov: 72 },
  { p: 0.830, pos: [-25.0, 2.17, 2.5], target: [-18, 2.03, 2.5], fov: 70 },
  // ── X-ray 유체 흐름 (1번 배관 → 기계실)
  { p: 0.846, pos: [-30, 18, 30], target: [-10, 2, 1], fov: 50 },
  { p: 0.866, pos: [2, 22, 38], target: [14, 2, -3], fov: 50 },
  // ── 기계실 탱크 + 펌프
  { p: 0.880, pos: [31, 6.5, -21], target: [22, 2.2, -6.5], fov: 50 },
  { p: 0.895, pos: [29, 4.6, -17], target: [23, 2.0, -5.5], fov: 50 },
  // ── 공급 입상관을 따라 수직 상승 (층 관통 → 지붕 위)
  { p: 0.906, pos: [26.0, 3.0, -2.2], target: [25.3, 40, -3.4], fov: 62 },
  { p: 0.920, pos: [26.0, 40, -2.2], target: [24.8, 80, -3.0], fov: 62 },
  // ── 시네마틱 풀백: 전체 배관망 순환 (X-ray)
  { p: 0.936, pos: [62, 52, -64], target: [0, 14, 0], fov: 44 },
  { p: 0.955, pos: [78, 48, -82], target: [-2, 15, 2], fov: 42 },
  // ── 엔딩 (CI 카드 아래로 건물이 보이도록 target 을 위로)
  { p: 0.978, pos: [92, 56, -96], target: [0, 30, 0], fov: 42 },
  { p: 1.000, pos: [102, 60, -102], target: [0, 38, 0], fov: 42 },
];

export const QUALITY = {
  maxPixelRatio: 2,
  mobilePixelRatio: 1.25,
  shadows: true,            // 데스크톱에서만 1개의 방향광 그림자 (모바일 자동 off)
  shadowMapSize: 2048,
  toneMappingExposure: 0.92,
  aoStrength: 0.36,          // 층 경계 AO(접지·천장 근처 음영) 세기
  scrollDamping: 5.5,       // 스크롤 → 카메라 추종 감쇠 (클수록 즉각적)
  visDamping: 4.0,          // 레이어 페이드 속도
  autoplaySeconds: 110,     // 자동재생 시 전체 시퀀스 소요 시간(초)
  fluidParticles: 140,
  netParticles: 720,        // 순환 배관망 글로우 파티클 수 (모바일은 절반)
};
