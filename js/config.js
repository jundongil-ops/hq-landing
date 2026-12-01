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
    telecom: '#18A99B',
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
    worker: { vest: '#FF7A00', helmet: '#FFFFFF', skin: '#E0B48C', pants: '#2C3440' },
  },
  // 검사 시퀀스 대상 메인 배관 (냉각수 CWS DN600)
  mainPipe: { y: 2.0, z: 2.5, r: 0.305, x0: -36, x1: 17 },
  flangeX: -7.5,
  weldX: -2.5,
  supportX: 0,
  supportSpacing: 5,
  tank: { x: 22.5, z: -7.5, r: 1.75, h: 4.0 },
};

/* 레이어 가시성 프리셋 (0 = 숨김, 1 = 완전 표시). 값은 시간 기반으로 부드럽게 보간됩니다. */
const ALL = { steel: 1, electrical: 1, fire: 1, telecom: 1, hvac: 1, piping: 1, arch: 1, mainPipe: 1, fluid: 0, tank: 1, workers: 1 };
const tradeVis = (t) => ({
  steel: t === 'steel' ? 1 : 0.16, electrical: 0.05, fire: 0.04, telecom: 0.05, hvac: 0.05, piping: 0.035,
  arch: 0.08, mainPipe: t === 'piping' ? 1 : 0.06, fluid: 0, tank: t === 'piping' ? 1 : 0.06, workers: 0, [t]: 1,
});
const INSPECT = { steel: 0.5, electrical: 0.14, fire: 0.14, telecom: 0.14, hvac: 0.14, piping: 0.5, arch: 0.12, mainPipe: 1, fluid: 0, tank: 0.5, workers: 1 };
const XRAY = { steel: 0.14, electrical: 0.05, fire: 0.05, telecom: 0.05, hvac: 0.05, piping: 0.08, arch: 0.05, mainPipe: 0.22, fluid: 1, tank: 0.55, workers: 0.2 };

export const STAGES = [
  { id: 'overview', group: '오프닝', start: 0.00, end: 0.04, ko: '전체 조망', en: 'Overview', vis: ALL,
    desc: '다층 철골 플랜트의 전경입니다. 스크롤을 내리면 HQ의 시공·품질 스토리가 시작됩니다.' },
  { id: 'side', group: '오프닝', start: 0.04, end: 0.10, ko: '측면', en: 'Side View', vis: ALL,
    desc: '7개 층, 70m × 30m 개방형 철골 프레임. 기둥·보 그리드와 측면 설비실을 확인합니다.' },
  { id: 'top', group: '오프닝', start: 0.10, end: 0.165, ko: '상공', en: 'Top / Aerial View', vis: ALL,
    desc: '지붕 위 외조기(MAU) 2열과 대구경 배관 라인 — 상공에서 배치를 한눈에.' },
  { id: 'front', group: '오프닝', start: 0.165, end: 0.21, ko: '정면', en: 'Front View', vis: ALL,
    desc: '정면 입면. 이제 건물 내부로 진입합니다.' },
  { id: 'enter', group: '오프닝', start: 0.21, end: 0.26, ko: '건물 진입', en: 'Interior', vis: ALL,
    desc: '1층 설비 통로를 따라 이동 — 수전반, 펌프, 저장 탱크가 늘어선 공간.' },

  { id: 'steel', group: '공종', trade: 'steel', start: 0.26, end: 0.31, ko: '철골', en: 'Structural Steel', vis: tradeVis('steel'),
    desc: 'H형강 기둥·보·데크 — 구조 정밀도 ±3mm 관리, 고장력 볼트 체결 검사.' },
  { id: 'electrical', group: '공종', trade: 'electrical', start: 0.31, end: 0.36, ko: '전기', en: 'Electrical', vis: tradeVis('electrical'),
    desc: '래더형 케이블 트레이와 수배전반(MCC/Panel) 라인업.' },
  { id: 'fire', group: '공종', trade: 'fire', start: 0.36, end: 0.41, ko: '소방', en: 'Fire Protection', vis: tradeVis('fire'),
    desc: '층별 스프링클러 메인·가지배관과 헤드, 소화전 및 소방 입상관.' },
  { id: 'telecom', group: '공종', trade: 'telecom', start: 0.41, end: 0.46, ko: '통신', en: 'Telecom / Instrumentation', vis: tradeVis('telecom'),
    desc: '통신 트레이, 계장 신호선, 현장 계기(Transmitter)와 통신 랙.' },
  { id: 'hvac', group: '공종', trade: 'hvac', start: 0.46, end: 0.51, ko: '외조기', en: 'Make-up Air Unit / HVAC', vis: tradeVis('hvac'),
    desc: '지붕 외조기(MAU) 28대와 상부층을 관통하는 대형 덕트 계통.' },
  { id: 'piping', group: '공종', trade: 'piping', start: 0.51, end: 0.56, ko: '배관', en: 'Piping', vis: tradeVis('piping'),
    desc: '6개 층 다단 배관 랙 · 입상관 · 분기관 · 밸브 — 색상 코드별 냉각수·공정수·가스·스팀 라인.' },

  { id: 'approach', group: '배관 검사', start: 0.56, end: 0.60, ko: '메인 배관 접근', en: 'Main Pipe Line', vis: INSPECT,
    desc: '냉각수 주배관(CWS, DN600)을 따라 근접 검사를 시작합니다.' },
  { id: 'flange', group: '배관 검사', start: 0.60, end: 0.66, ko: '플랜지 연결부', en: 'Flange Joint', vis: INSPECT, callout: 'flange',
    desc: '면 형태 · 가스켓 · 볼트/너트 사양 및 체결 토크를 확인합니다.' },
  { id: 'weld', group: '배관 검사', start: 0.66, end: 0.72, ko: '용접부', en: 'Weld Joint', vis: INSPECT, callout: 'weld',
    desc: 'ASME B31.3 기준, CWI 육안검사(VT) 항목별 판정.' },
  { id: 'support', group: '배관 검사', start: 0.72, end: 0.78, ko: '배관 서포트', en: 'Pipe Support', vis: INSPECT, callout: 'support',
    desc: '지지 간격 · 서포트 형식 · 고정 상태 등 설치기준 준수 여부.' },

  { id: 'zoomout', group: '유체 흐름', start: 0.78, end: 0.82, ko: '현장 스케일', en: 'Site Scale', vis: { ...ALL, electrical: 0.25, fire: 0.25, telecom: 0.25, hvac: 0.25, piping: 0.45, arch: 0.3 },
    desc: '배관과 주변 설비, 작업자 스케일로 시야를 넓힙니다.' },
  { id: 'inpipe', group: '유체 흐름', start: 0.82, end: 0.86, ko: '배관 내부', en: 'Inside the Pipe', vis: { ...XRAY, mainPipe: 0.45, steel: 0.2 },
    desc: '배관 내부로 진입 — 유체가 흐르기 시작합니다.' },
  { id: 'flow', group: '유체 흐름', start: 0.86, end: 0.92, ko: '유체 흐름', en: 'Fluid Flow · X-ray', vis: XRAY,
    desc: '건물 투시 뷰에서 유체가 주배관을 따라 기계실로 이동합니다.' },
  { id: 'tank', group: '유체 흐름', start: 0.92, end: 0.95, ko: '기계실 탱크', en: 'Mechanical Room Tank', vis: { ...XRAY, tank: 0.6 },
    desc: '유체가 기계실 탱크에 도달 — 충수 완료.' },
  { id: 'finale', group: '엔딩', start: 0.95, end: 1.00, ko: 'HIGH-QUALITY', en: 'HQ', vis: { ...ALL, fluid: 0 },
    desc: 'High-Quality of Hi-Tech, all partner all win-win' },
];

/* 카메라 키프레임. CatmullRomCurve3(centripetal)로 pos/target 두 경로를 만들고,
   진행률 p를 키프레임 구간에 정확히 매핑합니다(키프레임 p 지점에서 정확히 해당 pos를 지남). */
export const CAMERA_KEYS = [
  // ── 오프닝: 전체 조망 (건물이 화면 우측에 오도록 target 을 좌측으로 오프셋)
  { p: 0.000, pos: [-84, 56, -86], target: [15, 11, -15], fov: 42 },
  { p: 0.035, pos: [-92, 50, -78], target: [14, 11, -16], fov: 42 },
  // ── 측면 (짧은 변, -X 방향에서)
  { p: 0.070, pos: [-104, 20, 18], target: [0, 14, 0], fov: 42 },
  { p: 0.095, pos: [-98, 32, -16], target: [0, 15, 0], fov: 42 },
  // ── 상공 (평면 뷰에서 약 180° 회전)
  { p: 0.120, pos: [-3.0, 128, 2.0], target: [0, 0, 0], fov: 44 },
  { p: 0.135, pos: [-0.6, 128, 3.6], target: [0, 0, 0], fov: 44 },
  { p: 0.150, pos: [2.6, 128, 2.4], target: [0, 0, 0], fov: 44 },
  { p: 0.162, pos: [3.0, 128, -2.0], target: [0, 0, 0], fov: 44 },
  // ── 정면 (긴 변, -Z 방향에서)
  { p: 0.190, pos: [6, 18, -92], target: [0, 13, 0], fov: 42 },
  { p: 0.208, pos: [-3, 7, -52], target: [-2.5, 5, 0], fov: 46 },
  // ── 건물 진입 → 1층 통로 돌리
  { p: 0.232, pos: [-2.5, 2.5, -21], target: [-2.5, 2.3, 0], fov: 55 },
  { p: 0.255, pos: [-4, 2.3, -3], target: [-20, 2.5, -4.2], fov: 60 },
  // ── 공종 하이라이트
  { p: 0.270, pos: [-21, 7.8, -8.2], target: [4, 12, 4], fov: 62 },        // 철골
  { p: 0.300, pos: [-17.5, 8.4, -7.8], target: [6, 13, 4], fov: 62 },
  { p: 0.320, pos: [-5.4, 2.15, -7.75], target: [-20, 1.3, -7.75], fov: 62 }, // 전기 (수배전반 통로)
  { p: 0.350, pos: [-6.8, 2.05, -7.7], target: [-21, 1.5, -7.9], fov: 62 },
  { p: 0.370, pos: [-24, 12.4, -9.0], target: [2, 10.5, 3], fov: 62 },     // 소방
  { p: 0.400, pos: [-21, 12.8, -8.8], target: [5, 11.5, 3], fov: 62 },
  { p: 0.420, pos: [1.5, 8.0, -7.0], target: [10, 6.6, -12.4], fov: 60 },  // 통신
  { p: 0.450, pos: [3.5, 8.2, -7.4], target: [11.5, 6.8, -12.6], fov: 60 },
  { p: 0.470, pos: [-52, 48, -34], target: [2, 30, 0], fov: 50 },          // 외조기 (지붕)
  { p: 0.500, pos: [-40, 50, -40], target: [8, 30, 0], fov: 50 },
  { p: 0.520, pos: [31, 12.3, -8.0], target: [0, 12.5, 4.5], fov: 64 },    // 배관
  { p: 0.550, pos: [27, 12.6, -7.6], target: [-4, 12, 5], fov: 64 },
  // ── 배관 근접 검사
  { p: 0.585, pos: [-14, 4.0, -1.0], target: [-7.5, 2.0, 2.5], fov: 52 },
  { p: 0.615, pos: [-8.9, 2.55, 0.85], target: [-7.5, 2.05, 2.5], fov: 45 }, // 플랜지
  { p: 0.650, pos: [-8.6, 2.45, 0.95], target: [-7.5, 2.0, 2.5], fov: 45 },
  { p: 0.680, pos: [-3.7, 2.5, 1.0], target: [-2.5, 2.0, 2.5], fov: 45 },   // 용접부
  { p: 0.710, pos: [-3.4, 2.4, 1.05], target: [-2.5, 2.0, 2.5], fov: 45 },
  { p: 0.740, pos: [-1.7, 2.1, 0.45], target: [0, 1.45, 2.5], fov: 48 },   // 서포트
  { p: 0.770, pos: [-1.4, 1.95, 0.55], target: [0, 1.4, 2.5], fov: 48 },
  // ── 줌아웃 (작업자 스케일)
  { p: 0.800, pos: [-13.5, 3.3, -1.2], target: [-3, 1.2, 3.2], fov: 58 },
  { p: 0.815, pos: [-17.5, 3.6, -1.5], target: [-6, 1.3, 3.0], fov: 58 },
  // ── 배관 내부 진입 (직선 구간은 같은 축 위에 키를 여러 개 두어 곡선이 배관 밖으로 휘지 않게 함)
  { p: 0.832, pos: [-41, 3.0, 4.6], target: [-34, 2.0, 2.5], fov: 55 },
  { p: 0.842, pos: [-37.0, 2.02, 2.5], target: [-30, 2.0, 2.5], fov: 66 },
  { p: 0.848, pos: [-34.0, 2.02, 2.5], target: [-27, 2.0, 2.5], fov: 72 },
  { p: 0.855, pos: [-29.5, 2.02, 2.5], target: [-22.5, 2.0, 2.5], fov: 72 },
  { p: 0.862, pos: [-25.0, 2.02, 2.5], target: [-18, 2.0, 2.5], fov: 70 },
  // ── X-ray 유체 흐름
  { p: 0.880, pos: [-30, 18, 30], target: [-10, 2, 1], fov: 50 },
  { p: 0.915, pos: [2, 22, 38], target: [14, 2, -3], fov: 50 },
  // ── 기계실 탱크
  { p: 0.930, pos: [31, 6.5, -21], target: [22, 2.2, -7], fov: 50 },
  { p: 0.944, pos: [29, 4.8, -18], target: [22.5, 2.4, -7.5], fov: 50 },
  // ── 수직 상승 (층 관통 → 지붕 위)
  { p: 0.954, pos: [23.3, 3.0, -2.4], target: [23.0, 40, -2.6], fov: 62 },
  { p: 0.968, pos: [23.3, 40, -2.4], target: [22.3, 80, -2.6], fov: 62 },
  // ── 와이드 풀백 + 엔딩
  { p: 0.985, pos: [86, 62, -86], target: [0, 26, 0], fov: 42 },
  { p: 1.000, pos: [102, 60, -102], target: [0, 40, 0], fov: 42 },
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
};
