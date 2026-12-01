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
  ciCandidates: ['assets/ci/hq-ci-transparent.png', 'assets/ci/법인CI.png', 'assets/ci/hq-ci.png', 'assets/ci/hq-ci.svg'],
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
    sky: ['#D0D4D8', '#E8EAED'],
    ground: '#F2F4F5',
    groundLine: '#3A3F45',
    steel: '#8B3A2B',
    primary: '#8B3A2B',          // 철골 적갈색(산화철 프라이머) — 주요 기둥 포함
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
    duct: '#C9CED3',
    ductGalva: '#B7BCC2',
    ductCoated: '#E6E2D8',
    ductPvc: '#7E868E',
    ductPvcFlange: '#6A7178',
    mau: '#F7F8F9',
    fan: '#4B525A',
    pipes: { orange: '#E56F1A', blue: '#1E6FB5', green: '#149C6A', yellow: '#F0C400', red: '#D7262E', purple: '#B03BC8' },
    sus: '#C9CED3',
    susDark: '#9AA1A8',
    susBright: '#D8DDE2',
    vessel: '#C9CED3',
    pump: '#8A929A',
    piping: '#149C6A',           // 배관/CWS 본관 도장색 (녹색·틸)
    mainPipe: '#149C6A',
    flange: '#C5CAD0',           // Line No.1 플랜지는 SUS
    bolt: '#4A4F55',
    gasket: '#151515',
    weld: '#A7ADB3',
    support: '#7E858D',
    tank: '#C9CED3',             // 압력용기는 SUS 유지
    upw: '#B7E8F0',              // 초순수 — 투명 PVDF/PFA 시안 틴트
    waste: '#F5F6F8',            // 폐수 — 백색
    pcw: '#1E6FB5',              // PCW — 블루
    bulkGas: '#E8A317',          // BULK GAS 대표색(라인별 팔레트 변동)
    sGas: '#6C3FCF',             // S-GAS 대표색
    chemical: '#C23A8A',         // 케미컬 대표색
    fluid: '#3FD0FF',
    flowSupply: '#38D6FF',       // 순환: 공급(Supply)
    flowReturn: '#FFB23F',       // 순환: 환수(Return)
    worker: { vest: '#FF7A00', helmet: '#FFFFFF', skin: '#E0B48C', pants: '#2C3440' },
  },
  // 검사 시퀀스 대상 메인 배관 (냉각수 CWS DN600)
  mainPipe: { y: 2.0, z: 2.5, r: 0.305, x0: -36, x1: 17 },
  flangeX: -7.5,
  weldX: -2.5,
  supportX: 2,
  supportSpacing: 7,  // 시방서 횡주배관 SUPPORT SPAN — 600A (DN600) = 7.0 m
  vent: { x: -29.0, start: 0.834, end: 0.850 },  // 본관 상부 벤트 · 기수압 테스트
  tank: { x: 22.5, z: -7.5, r: 1.75, h: 3.4, skirt: 1.1 },
  // 순환 배관망: 공급 입상관(탱크 옆) / 환수 하강관(서측 끝) — 탱크 → 펌프 → 입상관 → 층별 헤더 → 분기 → 하강관 → 1번 배관 → 탱크
  loop: { riserX: 24.6, riserZ: -4.2, pumpZ: -4.2, downX: -34.0 },
  // 시스템실링(클린룸 천장) / DCC 설치 구역 (최상층, 서측 구역 — 수직 상승 카메라 경로와 분리)
  cleanZone: { x0: -33, x1: 8, z0: -11.5, z1: 11.5 },
};

/* 공종 식별색 (본관 도장 · 단계 UI 닷/라벨). 철골 적갈색 #8B3A2B. 가스는 대표색(라인별 팔레트 변동). */
export const TRADE_COLORS = {
  steel: '#8B3A2B',
  fire: '#D7262E',
  piping: '#149C6A',
  upw: '#7ED4E0',
  waste: '#E8EAED',
  pcw: '#1E6FB5',
  bulk: '#E8A317',
  sgas: '#6C3FCF',
  chem: '#C23A8A',
};

/* 레이어 가시성 프리셋 (0 = 숨김, 1 = 완전 표시). 값은 시간 기반으로 부드럽게 보간됩니다. */
const UTIL = { upw: 1, waste: 1, pcw: 1, bulk: 1, sgas: 1, chem: 1 };
const ALL = { steel: 1, electrical: 1, fire: 1, control: 1, hvac: 1, piping: 1, duct: 1, ceiling: 1, dcc: 1, ...UTIL, arch: 1, mainPipe: 1, fluid: 0, net: 0, tank: 1, loopPipe: 1, workers: 1 };
const tradeVis = (t) => {
  const v = {
    steel: 0.16, electrical: 0.05, fire: 0.04, control: 0.05, hvac: 0.05, piping: 0.035,
    duct: 0.04, ceiling: 0.05, dcc: 0.05, upw: 0.04, waste: 0.04, pcw: 0.04, bulk: 0.04, sgas: 0.04, chem: 0.04,
    arch: 0.08, mainPipe: 0.06, fluid: 0, net: 0, tank: 0.06, loopPipe: 0.06, workers: 0,
  };
  v[t] = 1;
  if (t === 'piping') { v.mainPipe = 1; v.tank = 1; }
  if (t === 'hvac') v.duct = 0.22;
  if (t === 'duct') v.hvac = 0.22;
  return v;
};
const INSPECT = { steel: 0.5, electrical: 0.14, fire: 0.14, control: 0.14, hvac: 0.14, piping: 0.5, duct: 0.14, ceiling: 0.1, dcc: 0.12, upw: 0.12, waste: 0.12, pcw: 0.14, bulk: 0.12, sgas: 0.1, chem: 0.12, arch: 0.12, mainPipe: 1, fluid: 0, net: 0, tank: 0.5, loopPipe: 0.5, workers: 1 };
const XRAY = { steel: 0.14, electrical: 0.04, fire: 0.04, control: 0.04, hvac: 0.04, piping: 0.07, duct: 0.05, ceiling: 0.04, dcc: 0.05, upw: 0.05, waste: 0.05, pcw: 0.06, bulk: 0.05, sgas: 0.04, chem: 0.05, arch: 0.05, mainPipe: 0.22, fluid: 1, net: 0, tank: 0.55, loopPipe: 0.45, workers: 0.2 };
const RECIRC = { steel: 0.28, electrical: 0.03, fire: 0.03, control: 0.03, hvac: 0.05, piping: 0.06, duct: 0.05, ceiling: 0.05, dcc: 0.08, upw: 0.05, waste: 0.04, pcw: 0.06, bulk: 0.05, sgas: 0.03, chem: 0.04, arch: 0.08, mainPipe: 0.12, fluid: 0, net: 1, tank: 0.85, loopPipe: 0.0, workers: 0 };

export const STAGES = [
  { id: 'overview', group: '오프닝', start: 0.00, end: 0.03, ko: '전체 조망', en: 'Overview', card: false, vis: ALL,
    desc: '다층 철골 플랜트 전경' },
  { id: 'side', group: '오프닝', start: 0.03, end: 0.065, ko: '측면', en: 'Side View', card: false, vis: ALL,
    desc: '7개 층, 70m × 30m 개방형 철골 프레임' },
  { id: 'top', group: '오프닝', start: 0.065, end: 0.10, ko: '상공', en: 'Top / Aerial View', card: false, vis: ALL,
    desc: '지붕 외조기(MAU) 2열, 대구경 배관' },
  { id: 'front', group: '오프닝', start: 0.10, end: 0.13, ko: '정면', en: 'Front View', card: false, vis: ALL,
    desc: '정면 입면, 내부 진입' },
  { id: 'enter', group: '오프닝', start: 0.13, end: 0.16, ko: '건물 진입', en: 'Interior', card: false, vis: ALL,
    desc: '1층 설비 통로, 배관·펌프·압력용기' },

  { id: 'piping', group: '공종', trade: 'piping', start: 0.16, end: 0.192, ko: '배관', en: 'Piping', vis: tradeVis('piping'),
    desc: '다단 랙 · 입상관 · 분기관 · 밸브. Line No.1 CWS DN600' },
  { id: 'fire', group: '공종', trade: 'fire', start: 0.192, end: 0.224, ko: '소방', en: 'Fire Protection', vis: tradeVis('fire'),
    desc: '스프링클러 메인·가지배관, 헤드, 소화전, 입상관' },
  { id: 'hvac', group: '공종', trade: 'hvac', start: 0.224, end: 0.256, ko: '외조기', en: 'Make-up Air Unit / HVAC', vis: tradeVis('hvac'),
    desc: '지붕 외조기(MAU) 28대, 급기 계통' },
  { id: 'duct', group: '공종', trade: 'duct', start: 0.256, end: 0.288, ko: '덕트', en: 'Ductwork', vis: tradeVis('duct'),
    desc: '갈바 · 코팅(PVDF) · FM PVC 덕트' },
  { id: 'steel', group: '공종', trade: 'steel', start: 0.288, end: 0.320, ko: '철골', en: 'Structural Steel', vis: tradeVis('steel'),
    desc: 'H형강 기둥·보·가새·데크' },
  { id: 'electrical', group: '공종', trade: 'electrical', start: 0.320, end: 0.352, ko: '전기', en: 'Electrical', vis: tradeVis('electrical'),
    desc: '케이블 트레이, 수배전반, 변압기' },
  { id: 'control', group: '공종', trade: 'control', start: 0.352, end: 0.384, ko: '제어', en: 'Control / Instrumentation', vis: tradeVis('control'),
    desc: 'PLC·DDC 제어반, HMI, 현장 계기' },
  { id: 'ceiling', group: '공종', trade: 'ceiling', start: 0.384, end: 0.416, ko: '시스템실링', en: 'System Ceiling', vis: tradeVis('ceiling'),
    desc: '클린룸 천장 그리드, FFU, 블랭크 패널' },
  { id: 'dcc', group: '공종', trade: 'dcc', start: 0.416, end: 0.448, ko: 'DCC', en: 'Dry Cooling Coil', vis: tradeVis('dcc'),
    desc: '리턴 구간 코일 뱅크, 냉수 헤더' },
  { id: 'upw', group: '공종', trade: 'upw', start: 0.448, end: 0.480, ko: '초순수', en: 'UPW · Ultrapure Water', vis: tradeVis('upw'),
    desc: '투명 EP 이중관, 정제 스키드, 층별 공급' },
  { id: 'waste', group: '공종', trade: 'waste', start: 0.480, end: 0.512, ko: '폐수', en: 'Wastewater', vis: tradeVis('waste'),
    desc: '드레인·입상 오수관, 중화 처리조' },
  { id: 'pcw', group: '공종', trade: 'pcw', start: 0.512, end: 0.544, ko: 'PCW', en: 'Process Cooling Water', vis: tradeVis('pcw'),
    desc: '공정냉각수 루프, 열교환기 스키드' },
  { id: 'bulk', group: '공종', trade: 'bulk', start: 0.544, end: 0.576, ko: 'BULK GAS', en: 'Bulk Gas', vis: tradeVis('bulk'),
    desc: '벌크 탱크, 기화기, 인입 주배관' },
  { id: 'sgas', group: '공종', trade: 'sgas', start: 0.576, end: 0.608, ko: 'S-GAS', en: 'Specialty Gas', vis: tradeVis('sgas'),
    desc: '가스 캐비닛, 소구경 튜빙' },
  { id: 'chem', group: '공종', trade: 'chem', start: 0.608, end: 0.640, ko: '케미컬', en: 'Chemical · CCSS', vis: tradeVis('chem'),
    desc: 'CCSS 캐비닛, 이중 재킷 배관' },

  { id: 'approach', line1: true, group: '1번 배관 검사', start: 0.64, end: 0.67, ko: '1번 배관 접근', en: 'Line No.1', vis: INSPECT,
    desc: 'Line No.1 CWS DN600 근접 검사' },
  { id: 'flange', group: '1번 배관 검사', start: 0.67, end: 0.71, ko: '플랜지 연결부', en: 'Line No.1 · Flange Joint', vis: INSPECT, callout: 'flange',
    desc: '면 형태 · 가스켓 · 볼트 토크' },
  { id: 'weld', group: '1번 배관 검사', start: 0.71, end: 0.75, ko: '용접부', en: 'Line No.1 · Weld Joint', vis: INSPECT, callout: 'weld',
    desc: 'ASME B31.3, CWI 육안검사(VT)' },
  { id: 'support', group: '1번 배관 검사', start: 0.75, end: 0.79, ko: '배관 서포트', en: 'Line No.1 · Pipe Support', vis: INSPECT, callout: 'support',
    desc: '지지 간격 · 서포트 형식 · 고정 상태' },

  { id: 'zoomout', line1: true, group: '유체 순환', start: 0.79, end: 0.81, ko: '현장 스케일', en: 'Site Scale', vis: { ...ALL, electrical: 0.25, fire: 0.25, control: 0.25, hvac: 0.25, piping: 0.45, duct: 0.3, ceiling: 0.3, dcc: 0.3, upw: 0.25, waste: 0.25, pcw: 0.3, bulk: 0.25, sgas: 0.2, chem: 0.25, arch: 0.3 },
    desc: '배관, 설비, 작업자 스케일' },
  { id: 'inpipe', group: '유체 순환', start: 0.81, end: 0.834, ko: '배관 내부', en: 'Inside the Pipe', vis: { ...XRAY, mainPipe: 0.45, steel: 0.2 },
    desc: '배관 내부 진입, 냉각수 유동' },
  { id: 'vent', group: '유체 순환', start: 0.834, end: 0.850, ko: '기수압 테스트', en: 'Hydrostatic / Pneumatic Test', vis: { ...XRAY, mainPipe: 0.55, steel: 0.18 },
    desc: '벤트 게이지 확인' },
  { id: 'flow', group: '유체 순환', start: 0.850, end: 0.878, ko: '유체 흐름', en: 'Fluid Flow · X-ray', vis: XRAY,
    desc: '배관 → 기계실 유체 이동' },
  { id: 'tank', group: '유체 순환', start: 0.878, end: 0.906, ko: '기계실 압력용기', en: 'SUS Pressure Vessel', vis: { ...XRAY, tank: 0.7, loopPipe: 0.55 },
    desc: 'SUS 압력용기 도달, 펌프 가동' },
  { id: 'recirc', group: '유체 순환', start: 0.906, end: 0.962, ko: '전체 배관 순환', en: 'Closed-Loop Recirculation', vis: RECIRC,
    desc: '압력용기 → 입상관 → 헤더 → 환수 → 배관' },
  { id: 'finale', group: '엔딩', start: 0.962, end: 1.00, ko: 'High Quality', en: 'HQ', card: false, vis: { ...RECIRC, steel: 0.32, arch: 0.12, hvac: 0.12, tank: 0.9 },
    desc: 'High-Quality of Hi-Tech, all partner all win-win' },
];

export const CAMERA_KEYS = [
  // ── 오프닝 (0–16%)
  { p: 0.000, pos: [-84, 56, -86], target: [15, 11, -15], fov: 42 },
  { p: 0.022, pos: [-92, 50, -78], target: [14, 11, -16], fov: 42 },
  { p: 0.044, pos: [-104, 20, 18], target: [0, 14, 0], fov: 42 },
  { p: 0.060, pos: [-98, 32, -16], target: [0, 15, 0], fov: 42 },
  { p: 0.074, pos: [-3.0, 128, 2.0], target: [0, 0, 0], fov: 44 },
  { p: 0.084, pos: [-0.6, 128, 3.6], target: [0, 0, 0], fov: 44 },
  { p: 0.092, pos: [2.6, 128, 2.4], target: [0, 0, 0], fov: 44 },
  { p: 0.100, pos: [3.0, 128, -2.0], target: [0, 0, 0], fov: 44 },
  { p: 0.116, pos: [6, 18, -92], target: [0, 13, 0], fov: 42 },
  { p: 0.128, pos: [-3, 7, -52], target: [-2.5, 5, 0], fov: 46 },
  { p: 0.143, pos: [-2.5, 2.5, -21], target: [-2.5, 2.3, 0], fov: 55 },
  { p: 0.156, pos: [-6, 3.2, -4], target: [-22, 2.6, 2.5], fov: 60 },
  // ── 공종 1–9 (배관 → DCC)
  { p: 0.166, pos: [-31, 6.8, -8.0], target: [-2, 6.2, 4.0], fov: 64 },
  { p: 0.186, pos: [-27, 8.2, -7.6], target: [2, 7.6, 4.5], fov: 64 },
  { p: 0.198, pos: [-24, 12.4, -9.0], target: [2, 10.5, 3], fov: 62 },
  { p: 0.218, pos: [-21, 12.8, -8.8], target: [5, 11.5, 3], fov: 62 },
  { p: 0.230, pos: [-52, 48, -34], target: [2, 30, 0], fov: 50 },
  { p: 0.250, pos: [-40, 50, -40], target: [8, 30, 0], fov: 50 },
  { p: 0.262, pos: [-33, 19.2, -4.5], target: [-16, 17.4, 3.2], fov: 56 },
  { p: 0.282, pos: [-28, 17.0, 0.5], target: [-15, 16.2, 5.5], fov: 56 },
  { p: 0.294, pos: [-21, 7.8, -8.2], target: [4, 12, 4], fov: 62 },
  { p: 0.314, pos: [-17.5, 8.4, -7.8], target: [6, 13, 4], fov: 62 },
  { p: 0.326, pos: [-5.4, 2.15, -7.75], target: [-20, 1.3, -7.75], fov: 62 },
  { p: 0.346, pos: [-6.8, 2.05, -7.7], target: [-21, 1.5, -7.9], fov: 62 },
  { p: 0.358, pos: [-2.4, 8.3, -4.4], target: [6.0, 6.5, -12.0], fov: 58 },
  { p: 0.378, pos: [0.2, 8.3, -4.9], target: [8.0, 6.5, -12.2], fov: 58 },
  { p: 0.390, pos: [-28, 28.9, -9.5], target: [-6, 31.6, 2], fov: 66 },
  { p: 0.410, pos: [-24, 28.8, -10.0], target: [-2, 31.4, 3], fov: 66 },
  { p: 0.422, pos: [-30, 30.2, 6.0], target: [-8, 29.4, 12.6], fov: 62 },
  { p: 0.442, pos: [-27, 30.0, 5.6], target: [-4, 29.4, 12.6], fov: 62 },
  // ── 공종 10–15 (초순수 → 케미컬)
  { p: 0.456, pos: [40.0, 7.4, 22.5], target: [18.0, 3.6, 10.85], fov: 52 },
  { p: 0.472, pos: [16.0, 8.2, 22.0], target: [-10.0, 6.2, 10.85], fov: 50 },
  { p: 0.488, pos: [-20.0, 5.6, 22.5], target: [-31.0, 1.5, 13.0], fov: 52 },
  { p: 0.504, pos: [-22.5, 4.4, 20.0], target: [-30.5, 1.4, 13.1], fov: 50 },
  { p: 0.520, pos: [18.0, 8.0, 21.5], target: [4.0, 3.2, 11.2], fov: 54 },
  { p: 0.536, pos: [14.5, 6.6, 19.0], target: [4.2, 2.8, 11.2], fov: 52 },
  { p: 0.552, pos: [-55.0, 8.0, -20.0], target: [-38.0, 1.8, 1.0], fov: 50 },
  { p: 0.568, pos: [-50.0, 6.2, -14.0], target: [-37.5, 1.7, 1.5], fov: 50 },
  { p: 0.584, pos: [8.0, 13.4, -5.2], target: [0.5, 11.3, -13.2], fov: 54 },
  { p: 0.600, pos: [5.0, 12.6, -6.4], target: [0.0, 11.2, -13.3], fov: 52 },
  { p: 0.616, pos: [30.0, 5.8, 7.5], target: [18.0, 1.8, 13.0], fov: 52 },
  { p: 0.632, pos: [27.0, 4.8, 9.5], target: [18.2, 1.7, 13.1], fov: 50 },
  // ── 1번 배관 복귀·검사
  { p: 0.655, pos: [-14, 4.0, -1.0], target: [-7.5, 2.0, 2.5], fov: 52 },
  { p: 0.679, pos: [-8.9, 2.55, 0.85], target: [-7.5, 2.05, 2.5], fov: 45 },
  { p: 0.702, pos: [-8.6, 2.45, 0.95], target: [-7.5, 2.0, 2.5], fov: 45 },
  { p: 0.724, pos: [-3.7, 2.5, 1.0], target: [-2.5, 2.0, 2.5], fov: 45 },
  { p: 0.745, pos: [-3.4, 2.4, 1.05], target: [-2.5, 2.0, 2.5], fov: 45 },
  { p: 0.756, pos: [-9.5, 6.8, -7.2], target: [0.5, 1.15, 2.5], fov: 50 },
  { p: 0.770, pos: [-5.2, 5.2, -4.6], target: [2.0, 1.2, 2.5], fov: 48 },
  { p: 0.784, pos: [-1.0, 3.4, -1.8], target: [2.0, 1.25, 2.5], fov: 48 },
  { p: 0.805, pos: [-13.5, 3.3, -1.2], target: [-3, 1.2, 3.2], fov: 58 },
  { p: 0.816, pos: [-17.5, 3.6, -1.5], target: [-6, 1.3, 3.0], fov: 58 },
  // ── 배관 내부 진입
  { p: 0.822, pos: [-41, 3.0, 4.6], target: [-34, 2.0, 2.5], fov: 55 },
  { p: 0.828, pos: [-36.2, 2.17, 2.5], target: [-31.0, 2.05, 2.5], fov: 66 },
  { p: 0.833, pos: [-32.6, 2.17, 2.5], target: [-29.3, 2.08, 2.5], fov: 66 },
  // ── 벤트 기수압 테스트 (내부에서 게이지를 올려다봄 → 외부 확인)
  { p: 0.836, pos: [-30.9, 2.14, 2.5], target: [-29.0, 2.40, 2.5], fov: 60 },
  { p: 0.841, pos: [-30.25, 2.16, 2.36], target: [-29.0, 2.62, 2.5], fov: 52 },
  { p: 0.846, pos: [-30.7, 3.15, 1.45], target: [-29.0, 2.88, 2.5], fov: 46 },
  // ── 내부 주행 재개 → X-ray 유체 흐름
  { p: 0.852, pos: [-27.6, 2.17, 2.5], target: [-21.5, 2.03, 2.5], fov: 70 },
  { p: 0.860, pos: [-23.0, 2.17, 2.5], target: [-17.0, 2.03, 2.5], fov: 70 },
  { p: 0.870, pos: [-28, 16, 28], target: [-8, 2, 2], fov: 50 },
  { p: 0.884, pos: [2, 22, 38], target: [14, 2, -3], fov: 50 },
  // ── 기계실 압력용기 + 펌프
  { p: 0.894, pos: [32, 7.4, -22.5], target: [22.5, 3.1, -7.0], fov: 48 },
  { p: 0.904, pos: [30.5, 5.4, -18], target: [23.2, 2.7, -6.2], fov: 48 },
  // ── 공급 입상관: 하부에서 유체를 따라 상승 (측면 시야로 전 구간 보이게)
  { p: 0.908, pos: [32.8, 2.3, 5.2], target: [24.6, 1.8, -4.2], fov: 52 },
  { p: 0.918, pos: [33.6, 8.0, 5.8], target: [24.6, 9.2, -4.2], fov: 50 },
  { p: 0.928, pos: [34.4, 16.5, 6.2], target: [24.6, 18.0, -4.2], fov: 50 },
  { p: 0.938, pos: [35.0, 26.8, 6.6], target: [24.6, 29.0, -4.2], fov: 52 },
  // ── 풀백 · 순환 배관망 전체 글로우
  { p: 0.948, pos: [48, 38, -30], target: [4, 16, 0], fov: 48 },
  { p: 0.960, pos: [72, 48, -72], target: [0, 16, 2], fov: 44 },
  // ── 엔딩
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
  autoplaySeconds: 140,     // 자동재생 시 전체 시퀀스 소요 시간(초)
  fluidParticles: 140,
  netParticles: 720,        // 순환 배관망 글로우 파티클 수 (모바일은 절반)
};
