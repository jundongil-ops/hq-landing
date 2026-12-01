# 주식회사 에이치큐 (HQ · High Quality) — Three.js 스크롤 스토리텔링 랜딩 페이지

> **High-Quality of Hi-Tech, all partner all win-win**

다층 철골 플랜트 3D 모델을 스크롤 진행률(0~100%)에 맞춰
**오프닝 카메라 워크 → 15개 공종 하이라이트 → 1번 배관 근접 검사·내부 → 기계실 압력용기 → 전체 배관 순환 → 엔딩 CI** 순서로 보여주는
**정적(Static) 기업 랜딩 페이지**입니다.

- 백엔드 서버 / DB / 유료 API **없음** → GitHub Pages, Cloudflare Pages 등 무료 정적 호스팅에 그대로 배포
- **빌드 과정 없음**: `index.html` + CSS + ES Module(JS). three.js는 `vendor/`에 포함(오프라인 동작)
- 전송량: three.js 약 171 KB(gzip) + 앱 코드 약 40 KB(gzip) + CI PNG 23 KB
- 건물: **70m × 30m, 7개 층(바닥 + 중간층 6 + 지붕)**, 6개 층 다단 배관 랙(헤더 약 100개 + 입상관·분기관·밸브·플랜지)
- 드로우콜 약 **38~76회/프레임** (InstancedMesh 배칭, 공유 지오메트리·재질, 순환 배관망은 병합 지오메트리 3 드로우콜)
- 운영 URL: **https://jundongil-ops.github.io/hq-landing/** (GitHub Pages)

---

## 1. 프로젝트 구조

```
hq-landing/
├─ index.html            # 마크업 (헤더, 오버레이, 회사소개·문의 섹션), importmap
├─ css/style.css         # 전체 스타일 (반응형, prefers-reduced-motion 대응)
├─ js/
│  ├─ config.js          # ★ 단일 설정: 브랜드/CI 경로, 건물 비례·색상, 스테이지 구간, 카메라 키프레임, 품질 옵션
│  ├─ main.js            # 렌더러·조명·루프, 스크롤→진행률 매핑, 레이어 페이드, 유체/탱크 연출, 자동재생/일시정지
│  ├─ building.js        # 지반(블루프린트 캔버스 텍스처), 철골 기둥·보·가새·데크, 지붕, 측면 백색 설비실
│  ├─ systems.js         # 전기·소방·제어·외조기(HVAC)·덕트·배관·시스템실링·DCC·초순수·폐수·PCW·가스·케미컬, 1번 배관(플랜지/용접/서포트·표식), 압력용기·펌프, 작업자, 유체
│  ├─ flow.js            # 폐회로 순환 배관망 (압력용기→펌프→입상관→헤더→분기→환수→1번 배관→압력용기) 셰이더 + 글로우
│  ├─ camera.js          # CatmullRomCurve3 카메라 리그 (pos 경로 + lookAt 경로)
│  ├─ ui.js              # 진행률 표시, 단계 카드/도트/메뉴, 인스펙터 콜아웃(3D 앵커 + 리더 라인), CI 로더, 검사 문구
│  └─ lib.js             # Batch(InstancedMesh 빌더), LayerSet(레이어 불투명도 제어), H형강 단면 등 공용 유틸
├─ assets/
│  ├─ og-image.png       # 1200×630 공유 미리보기 이미지 (카카오톡·네이버·SNS)
│  ├─ favicon-32.png / apple-touch-icon.png
├─ assets/ci/
│  ├─ 법인CI.png         # ★ 실제 법인 CI (기본 사용)
│  ├─ hq-ci.svg          # CI SVG 재현본 (흰 배경) — PNG가 없을 때 폴백
│  ├─ hq-ci-white.svg    # 어두운 배경용 반전 CI (흰 글자 + 빨간 포인트) — 푸터
│  ├─ hq-ci-transparent.svg  # 투명 배경 검정 CI
│  └─ hq-emblem.svg      # 헤더/파비콘용 'HQ' 엠블럼
├─ vendor/three.module.min.js   # three.js r170 (MIT)
├─ robots.txt / sitemap.xml   # 검색엔진 수집 허용 + 사이트맵
├─ _headers              # Cloudflare Pages 캐시 헤더 (선택)
├─ .nojekyll             # GitHub Pages Jekyll 처리 비활성화
└─ README.md
```

## 2. 로컬 실행

ES Module 과 importmap 을 사용하므로 `file://` 로 직접 열지 말고 **로컬 웹 서버**로 실행하세요.

```bash
cd hq-landing

# 방법 A — Python (설치 불필요한 경우가 많음)
python3 -m http.server 8080
# → http://localhost:8080

# 방법 B — Node.js
npx serve .
# → 터미널에 표시되는 주소로 접속
```

유용한 URL 파라미터
- `?p=0.62` : 해당 진행률(62%)로 바로 이동 (개발·검수용)
- `?shadows=0` : 그림자 끄기 (저사양 PC 테스트)
- `?quality=low` : 모바일과 같은 저품질 모드 강제
- 검수/녹화용: `window.__hqCapture = { p: 0.62, t: 0 }` 로 진행률·시간을 고정(설정하지 않으면 무시됨)

단축키: **A** 자동재생 토글, **P** 애니메이션 일시정지/재개, **Esc** 단계 메뉴 닫기

## 3. Git 저장소

운영 저장소: `https://github.com/jundongil-ops/hq-landing` (main 브랜치 → GitHub Actions 로 Pages 자동 배포).
main 에 수정 사항을 올리면 1~2분 안에 사이트에 반영됩니다.

## 4. 무료 정적 배포

### GitHub Pages
1. GitHub 에 새 저장소를 만들고 `hq-landing` 폴더의 **내용물**을 저장소 루트에 올립니다.
   ```bash
   cd hq-landing
   git branch -M main
   git remote add origin https://github.com/<계정>/<저장소>.git
   git push -u origin main
   ```
2. 저장소 **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: **main** / 폴더 **/(root)** → Save
3. 1~2분 후 `https://<계정>.github.io/<저장소>/` 에서 확인합니다.
   - 모든 경로가 상대경로라 하위 경로(`/<저장소>/`)에서도 그대로 동작합니다.
   - `.nojekyll` 파일이 포함되어 있어 Jekyll 변환 없이 그대로 서빙됩니다.

### Cloudflare Pages
- **Git 연동**: Cloudflare 대시보드 → **Workers & Pages → Create → Pages → Connect to Git** → 저장소 선택
  - Framework preset: **None**
  - Build command: **(비워둠)**
  - Build output directory: **`/`** (저장소 루트)
- **직접 업로드**: **Create → Pages → Upload assets** 에서 `hq-landing` 폴더(또는 zip)를 끌어다 놓기
- **CLI**:
  ```bash
  npx wrangler pages deploy ./hq-landing --project-name hq-landing
  ```
- `_headers` 파일로 `vendor/`·`assets/` 정적 파일에 장기 캐시가 적용됩니다.

> Netlify, Vercel(정적), AWS S3 + CloudFront 등 다른 정적 호스팅에서도 폴더를 그대로 올리면 됩니다.

## 5. CI(로고) 이미지 교체 방법

- 실제 CI 파일을 **`assets/ci/법인CI.png`** 로 덮어쓰면 엔딩 화면의 흰색 CI 카드에 자동으로 사용됩니다.
- 로딩 우선순위는 `js/config.js` 의 `BRAND.ciCandidates` 입니다.
  ```js
  ciCandidates: ['assets/ci/법인CI.png', 'assets/ci/hq-ci.png', 'assets/ci/hq-ci.svg'],
  ```
  앞에서부터 차례로 로드를 시도하고, **처음 성공한 파일**을 사용합니다. PNG 가 없으면 SVG 재현본으로 자동 폴백합니다.
  (한글 파일명이 부담되면 `hq-ci.png` 로 저장해도 됩니다.)
- 엔딩 CI 는 `assets/ci/hq-ci-transparent.png`(원본 `법인CI.png` 흰 배경을 알파로 제거)를 스테인리스 배경 위에 카드 없이 표시합니다. CTA 버튼은 유지합니다.
- 헤더는 선명도를 위해 SVG 엠블럼(`hq-emblem.svg`) + HTML 워드마크를, 어두운 푸터는 반전 CI(`hq-ci-white.svg`, `BRAND.ciDarkCandidates`)를 사용합니다.
- 브랜드 컬러: 블랙 `#0B0B0C` / 화이트 `#FFFFFF` / 레드 `#E31B23` (`css/style.css` 의 `:root` 변수, `config.js` 의 `BRAND`).

## 6. 스크롤 타임라인 (스테이지 ↔ 진행률)

| # | 진행률 | 스테이지 | 연출 |
|---|---|---|---|
| 01 | 0 – 3% | 전체 조망 (Overview) | 고각 아이소메트릭 전경 + 히어로 문구 |
| 02 | 3 – 6.5% | 측면 (Side) | 짧은 변(-X) 측면으로 스윙 |
| 03 | 6.5 – 10% | 상공 (Top / Aerial) | 평면 뷰에서 약 180° 회전 |
| 04 | 10 – 13% | 정면 (Front) | 긴 변(-Z) 정면, 하강 |
| 05 | 13 – 16% | 건물 진입 (Interior) | 1층 진입 → 1번 배관 방향으로 돌리 |
| 06 | 16 – 19.2% | ① 배관 Piping | 다단 SUS 배관 랙(식별 밴드) + 1층 **1번 배관(Line No.1)** 강조 |
| 07 | 19.2 – 22.4% | ② 소방 Fire Protection | 스프링클러, 입상관, 소화전 (본체 SUS, 적색 밴드) |
| 08 | 22.4 – 25.6% | ③ 외조기 MAU / HVAC | 지붕 외조기(MAU) 28대 |
| 09 | 25.6 – 28.8% | ④ 덕트 Ductwork | 갈바 · 코팅(PVDF) · FM PVC 덕트 |
| 10 | 28.8 – 32% | ⑤ 철골 Structural Steel | H형강 기둥·보·가새·데크 |
| 11 | 32 – 35.2% | ⑥ 전기 Electrical | 케이블 트레이, 수배전반, 변압기 |
| 12 | 35.2 – 38.4% | ⑦ 제어 Control / Instrumentation | PLC·DDC 제어반, HMI, 계기 |
| 13 | 38.4 – 41.6% | ⑧ 시스템실링 System Ceiling | 최상층 클린룸 천장 그리드 + FFU |
| 14 | 41.6 – 44.8% | ⑨ DCC (Dry Cooling Coil) | 리턴 구간 코일 뱅크 + 냉수 헤더 |
| 15 | 44.8 – 48% | ⑩ 초순수 UPW | EP 이중 재킷 배관 + 정제 스키드 |
| 16 | 48 – 51.2% | ⑪ 폐수 Wastewater | 드레인·입상 오수관 + 처리조 |
| 17 | 51.2 – 54.4% | ⑫ PCW | 대구경 공정냉각수 루프 + 열교환기 스키드 |
| 18 | 54.4 – 57.6% | ⑬ BULK GAS | 야외 벌크 탱크·기화기·인입 주배관 |
| 19 | 57.6 – 60.8% | ⑭ S-GAS | 가스 캐비닛 + 소구경 튜빙 |
| 20 | 60.8 – 64% | ⑮ 케미컬 CCSS | 이중 재킷 케미컬 배관 + 캐비닛·토트 |
| 21 | 64 – 67% | 1번 배관 접근 | 복귀 — 'Line No.1' 태그는 이 구간부터 표시 |
| 22 | 67 – 71% | 1번 배관 · 플랜지 | 인스펙터: RF/FF, EPDM, B7/2H, 토크 |
| 23 | 71 – 75% | 1번 배관 · 용접부 | 인스펙터: ASME B31.3 / CWI VT PASS |
| 24 | 75 – 79% | 1번 배관 · 서포트 | 시방서 횡주배관 SUPPORT SPAN 7.0 m(600A), 지지간격 기준표, 7.0 m 치수선 |
| 25 | 79 – 81% | 현장 스케일 | 줌아웃 — 배관·설비·작업자 |
| 26 | 81 – 83.4% | 배관 내부 | 개방단 진입, 냉각수 유동 |
| 27 | 83.4 – 85% | 기수압 테스트 | 벤트 게이지 확인 (바늘이 시험 압력까지 상승) |
| 28 | 85 – 87.8% | 유체 흐름 (X-ray) | 배관 → 기계실 유체 이동 |
| 29 | 87.8 – 90.6% | 기계실 압력용기 | SUS 압력용기 도달, 펌프 가동 |
| 30 | 90.6 – 96.2% | 전체 배관 순환 | 입상관을 따라 상승 후 배관망 전체 글로우 |
| 31 | 96.2 – 100% | 엔딩 | SUS 실버 배경 위 CI + CTA (네이비 야간 무드는 X-ray 구간에만 사용) |

그 아래로 **회사 소개 → 문의(CTA) → 푸터** 정적 섹션이 이어집니다.

## 7. 스테이지·카메라 튜닝 (`js/config.js` 하나만 수정)

- **`STAGES`** : 각 스테이지의 `start`/`end`(0~1), 오버레이 문구(`ko`, `en`, `desc`), 강조할 공종(`trade`),
  레이어 가시성 프리셋(`vis`: 레이어별 0~1 불투명도), 인스펙터(`callout`).
- **`CAMERA_KEYS`** : `{ p, pos:[x,y,z], target:[x,y,z], fov }` 목록.
  - pos / target 각각 `CatmullRomCurve3`(centripetal)로 보간되며, **p 값에서 정확히 해당 지점을 통과**합니다.
  - 한 스테이지에 키 2개(시작/끝)를 두면 그 구간 동안 천천히 드리프트하며 머무릅니다.
  - 배관 내부처럼 직선으로 움직여야 하는 구간은 같은 축 위에 키를 3개 이상 두면 곡선이 휘지 않습니다.
  - 스테이지 구간을 바꾸면 해당 키의 `p` 도 같이 옮겨 주세요.
- **`BUILDING`** : 베이 크기/개수(`bayX`, `baysX`, `bayZ`, `baysZ`), 층 레벨(`levels`), 부재 단면, **모든 색상**(`colors`),
  메인 배관·플랜지·용접부·서포트·탱크 위치. 구조체·데크·지붕·블루프린트는 이 값에서 자동 생성됩니다.
  (설비 배치 일부는 50m × 20m 기준 좌표이므로 비례를 크게 바꾸면 `systems.js` 좌표와 카메라 키도 함께 조정하세요.)
- **`QUALITY`** : 픽셀비 상한, 그림자, 스크롤 감쇠, 레이어 페이드 속도, 자동재생 시간, 유체 파티클 수.
- **검사 문구** : `js/ui.js` 의 `CALLOUTS` (토크·치수는 **예시값**입니다. 실제 설계 사양으로 교체하세요).
- **회사 정보** : 주식회사 에이치큐 (HQ Co., Ltd.) · 경기도 평택시 고덕중앙로 290 10층 1061호 · 010-9698-0425 · hqpartner@naver.com
  — `index.html` 의 문의 섹션·푸터·JSON-LD(구조화 데이터) 세 곳에 들어 있습니다. 변경 시 세 곳을 함께 수정하세요.

## 8. 그래픽 품질 (데스크톱 고품질 / 모바일 저품질 자동 전환)

| 항목 | 데스크톱 (HIGH) | 모바일·`?quality=low` |
|---|---|---|
| 재질 | `MeshStandardMaterial` (거칠기/금속감) + PMREM 환경맵 반사 | `MeshLambertMaterial` |
| 톤매핑 | `NeutralToneMapping` (배관 색상 코드 채도 보존), 노출 `QUALITY.toneMappingExposure` | 동일 |
| AO 느낌 | 층 경계 AO 셰이더: 각 층 바닥 접지부·천장(보/데크 접합부) 근처를 어둡게 — 추가 패스 0 | 동일 |
| 그림자 | 방향광 1개, 2048² PCF Soft, 레이어 전환 중에만 갱신 | 끔 |
| 픽셀비 | `min(DPR, 2)` + MSAA | `min(DPR, 1.25)`, AA 끔 |

UI: 히어로 텍스트 순차 리빌, 스테이지 카드 진행 바, 인스펙터 항목 스태거 등장·체크 팝·PASS 스탬프, 리더 라인 드로잉,
엔딩 CI 카드 샤인 효과, 비네팅, 진행 바 글로우. 카메라는 smootherstep 기반 이징 + 거리 비례 미세 드리프트.

## 9. 성능 설계

- **InstancedMesh 배칭**: 기둥·보·가새·데크, 케이블 트레이 레일/렁, 수배전반, 스프링클러 헤드(약 2,400개), MAU/팬, 배관·엘보·플랜지·밸브 핸들휠,
  볼트·너트, 서포트, FFU·천장 그리드, DCC 코일·핀, 작업자 등 반복 요소를 공종별 몇 개의 메시로 묶음 → 전체 약 38~76 드로우콜.
- **순환 배관망**: 약 30개 경로를 하나의 BufferGeometry 로 병합(코어 + 가산 헤일로) + Points 글로우 파티클 → 3 드로우콜. 후처리(bloom) 없이 셰이더·가산 혼합으로 글로우 표현.
- **공유 지오메트리/재질**: 박스·원통·구·H형강 단면 지오메트리 재사용, 공종별 재질 1~3개.
- **레이어 디밍**: 재질을 처음부터 `transparent` 로 두고 `opacity`/`depthWrite` 만 변경 → 셰이더 재컴파일 없음.
- **조명**: HemisphereLight + DirectionalLight 1개. 그림자는 **데스크톱만** 2048² 1장,
  `shadowMap.autoUpdate=false` 로 레이어 전환 중에만 갱신 → 평상시 그림자 패스 비용 0.
- **픽셀비 상한**: 데스크톱 `min(DPR, 2)`, 모바일 `min(DPR, 1.25)` + 안티앨리어싱 off + 그림자 off.
- **포그/포스트프로세싱 없음**, 배경은 CSS 그라디언트(알파 캔버스).
- 탭이 숨겨지면 `requestAnimationFrame` 이 자동 정지합니다.

## 10. 접근성 / UX

- 상단 진행률 바 + % 표시, 현재 스테이지명
- 우측 단계 도트(데스크톱) / 단계 메뉴(전체) — 클릭 시 해당 스테이지로 이동
- **자동재생**(약 110초에 전체 시퀀스) / **애니메이션 일시정지**(유체·펄스 정지)
- `prefers-reduced-motion`: 스크롤 감쇠·페이드 즉시 처리, CSS 애니메이션 제거, 유체 속도 감소
- 반응형: 모바일에서 인스펙터는 하단 시트, 스테이지 카드는 상단으로 이동, 세로 화면은 FOV 자동 확장

## 11. 라이브러리 선택 메모

- **three.js r170** 을 `vendor/` 에 포함하고 importmap 으로 연결했습니다 (CDN 장애·오프라인에도 동작).
  CDN 을 쓰고 싶다면 `index.html` importmap 의 경로를
  `https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js` 로 바꾸면 됩니다.
- GSAP ScrollTrigger 대신 **네이티브 스크롤 진행률 매핑**(+ 지수 감쇠 스무딩)을 사용해 의존성과 용량을 줄였습니다.
  기능상 동일하게 0~100% 를 정밀 매핑합니다.

## 12. 알려진 한계

- 철골은 적갈색 산화철 프라이머(`#8B3A2B`, 주요 기둥 포함). 배관(CWS)은 틸-그린, 소방은 적색, 초순수는 투명 PVDF/PFA(시안 틴트), 폐수는 백색, PCW는 블루. BULK GAS·S-GAS·케미컬은 라인마다 결정적 시드의 팔레트 색을 씁니다.
- 오프닝(전체 조망·측면·상공·정면·건물 진입)과 엔딩에는 스테이지 캡션 카드를 띄우지 않습니다. 공종·검사·순환 구간만 짧은 명사구 설명 카드를 표시합니다.
- 스테이지 카드에는 `NN / 30` 카운터를 표시하지 않습니다. 유체 순환 카드는 ‘1번’·Line No.1 표현을 빼고 짧은 명사구로 씁니다.
- 배관 내부 주행 중 상부 벤트에서 기수압 테스트(게이지 바늘 상승)를 잠시 보여 줍니다.
- 전체 배관 순환은 압력용기 출구와 같은 글로우를 입상관·헤더·분기·환수 전 구간에 적용하고, 카메라가 입상관 하부에서 유체를 따라 올라간 뒤 배관망 전체로 풀백합니다. 이 구간은 실버 배경(야간 무드 해제)으로 밝게 유지합니다.

- 건물은 참고 영상의 분위기(개방형 철골, 색상 코드 배관, 지붕 MAU 2열)를 바탕으로 **절차적으로 생성한 개념 모델**이며 실제 도면/BIM 이 아닙니다.
  실제 BIM(glTF) 모델로 교체하려면 `GLTFLoader` + Draco/Meshopt 압축 사용을 권장합니다.
- 앰비언트 오클루전(AO)은 SSAO 대신 층 높이 기반 셰이더 음영 + 그림자로 근사했습니다(추가 렌더 패스 없음, 60fps 우선).
- 검사 항목의 토크값·허용 기준 수치는 **예시**이며 실제 프로젝트 사양·코드 원문으로 확인해야 합니다.

## 13. 검색엔진 등록 (네이버 · 구글 · 다음 · 빙)

사이트에는 이미 다음이 들어 있습니다: `<title>`, 한국어 meta description, canonical
(`https://jundongil-ops.github.io/hq-landing/`), Open Graph/Twitter 카드 + `assets/og-image.png`(1200×630),
JSON-LD `Organization`(회사명·주소·전화·이메일·로고), `robots.txt`, `sitemap.xml`, 파비콘.

### ① 네이버 서치어드바이저 (searchadvisor.naver.com)
1. 네이버 아이디로 로그인 → **웹마스터 도구 → 사이트 관리 → 사이트 등록**에 `https://jundongil-ops.github.io/hq-landing/` 입력
2. 소유 확인 방식 **HTML 태그** 선택 → 발급된 `<meta name="naver-site-verification" content="...">` 의 content 값을 복사
3. `index.html` 상단의 **"검색엔진 소유 확인"** 주석 안 네이버 줄을 주석 밖으로 꺼내 코드로 교체 → main 에 반영(1~2분) → **소유 확인** 클릭
4. **요청 → 사이트맵 제출**: `https://jundongil-ops.github.io/hq-landing/sitemap.xml`
5. **요청 → 웹 페이지 수집**: 메인 URL 수집 요청
6. **검증 → robots.txt** 에서 수집 허용 확인

### ② 구글 서치 콘솔 (search.google.com/search-console)
1. **속성 추가 → URL 접두어** 에 `https://jundongil-ops.github.io/hq-landing/` 입력
2. **HTML 태그** 방식 → `google-site-verification` 코드로 `index.html` 주석 줄 교체 → 반영 후 **확인**
3. **Sitemaps** 메뉴에서 `sitemap.xml` 제출 → **URL 검사**로 메인 URL **색인 생성 요청**

### ③ 다음(카카오) 검색등록 (register.search.daum.net)
- **사이트 등록**에서 URL·사이트명(주식회사 에이치큐)·설명 입력 후 신청 (별도 소유 확인 없음)

### ④ Bing 웹마스터 도구 (bing.com/webmasters)
- 구글 서치 콘솔 계정으로 **가져오기(Import)** 하면 사이트맵까지 한 번에 등록됩니다.

### 참고
- 반영까지 보통 수일~2주 정도 걸립니다. 회사명·주소·전화가 웹 전체에서 같은 표기로 노출될수록 유리합니다.
- **네이버 스마트플레이스**(지도·업체 정보)와 **구글 비즈니스 프로필**은 사업자 정보로 별도 등록하는 서비스입니다.
- 나중에 자체 도메인(예: `hq-partner.co.kr`)을 연결하면 canonical·og:url·JSON-LD url·`robots.txt`·`sitemap.xml` 의 주소를 새 도메인으로 바꾸고 검색엔진에 다시 등록하세요.
