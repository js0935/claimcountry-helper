# claimcountry-helper

브라우저 게임 **Claim Your Country**(`https://claimcountry.world/`)용 자동 클릭 도우미입니다. **Tampermonkey 유저스크립트**와 **Chrome MV3 확장**으로 모두 사용할 수 있습니다. 현재 버전 **v11.20**.
[![GitHub downloads](https://img.shields.io/github/downloads/js0935/claimcountry-helper/total)](https://github.com/js0935/claimcountry-helper/releases) [![Greasy Fork installs](https://img.shields.io/greasyfork/dt/612153)](https://greasyfork.org/zh-TW/scripts/612153) [![Greasy Fork installs/day](https://img.shields.io/greasyfork/dd/612153)](https://greasyfork.org/zh-TW/scripts/612153)

## 데스크톱 앱 (Windows, 브라우저 불필요)

**v11.3**부터 Electron 데스크톱 버전(`app/`)이 있습니다. [최신 릴리스](https://github.com/js0935/claimcountry-helper/releases/latest)에서 `Claim Country Helper Setup x.y.z.exe`를 받으세요. 게임 페이지를 내장하고 같은 `cc-helper.user.js`를 주입하므로 모든 기능이 그대로 동작합니다.

- 창을 닫아도 트레이에 상주 / 트레이 우클릭: 표시 · 시작/정지(F4) · 방어만(F8) · 프로필 · 미니 위젯 · 긴급 정지 · 종료
- 트레이 툴팁에 실행 상태 · 시간당 횟수 · 통제도 표시(5초마다 갱신)
- 전역 단축키 `F4` / `F8` (숨김 상태에서도 동작)
- 미니 위젯(항상 위, 더블클릭으로 메인 창)
- `electron-updater` 자동 업데이트, Windows 시작 시 실행(`--hidden`), 화면 항상 켜기, 오프라인 재시도 페이지, 확대/축소, 4개 언어 메뉴, 창 위치 기억

자세한 내용은 [`docs/APP.md`](docs/APP.md)(중국어)를 참고하세요.

## 최근 추가 (v10.7 – v11.8)

- **v10.7** 내 국가 이름 파싱(N8 우선 방어 동작)
- **v10.8** 도움 요청은 JOIN 버튼만 클릭(SHARE 오클릭 방지)
- **v10.9** 자동 귀환 방어, 화면 항상 켜기
- **v11.0** 지원 요청 자동화, Webhook 키워드 필터, 성공률 그래프, 대상 전환 기록, 프리셋 5종, 에일리언 남은 시간, Turnstile 경고, 상한 동적 배분, 168시간 기록, 길게 눌러 방어만, 팝업 확장
- **v11.1** 패널 다국어(en / ja / ko)
- **v11.2** 버전 확인을 `GM_xmlhttpRequest`로 변경(CSP 오류 해결)
- **v11.3–v11.5** Electron 데스크톱 앱(설치 파일 + 포터블, 트레이, 절전 방지, 자동 시작, 자동 업데이트)
- **v11.6** 트레이 실시간 상태, 전역 단축키, 자동 업데이트, 메뉴 다국어, 트레이 아이콘, 오프라인 페이지, 확대/축소, 기록 꺾은선, 국가 허용/차단 목록, Discord embed / ntfy 알림, ja/ko 보완, 정규분포 회피, 국가 목록 패널, 스마트 일정, 이벤트 리플레이, Playwright 스모크
- **v11.7** 트레이에서 시작/정지·방어만 전환, 미니 위젯, 다중 프로필, 일별 집계, 알림 등급, 창 위치 기억, 통계 확장, CSV에 이벤트
- **v11.8** 트레이 프로필 전환, 위젯 위치 기억 + 더블클릭으로 메인 표시, 긴급 정지, 로그/진단에 환경 정보, 번역 동기화

## 주요 기능

| 분류 | 내용 |
|---|---|
| 기본 | `button.claim`을 합성 `pointerdown`(무작위 좌표·간격)으로 클릭, 쿼터 표시(남은 수 / 상한 / 보충 카운트다운) |
| 대상 | 자동 전환(U6), 자기 나라 우선(N8), 다중 대상 순환(N9), 공격 모드(N10), 다음 나라(U7), 대상 나라로 이동(P17), 가중치 선택(Q28) |
| 작업 | 자동 참여(U8), 자동 투표(U9), 일일 채팅(M1), 동맹 신청(M2), 동맹 지원(M3), 동맹 투표(N11) |
| 안전 | 사람 같은 휴식(U13), "너무 빠름" 경고 시 10초 정지(U3), Turnstile 감지(N13), 연결 끊김 시 자동 새로고침(N2), 시간당 150 / 일일 500 상한 가드(U4), 차단 감지(P4) |
| 이벤트 | 외계인 침공 모드(P18): 오버레이를 열고 모선을 클릭, 이벤트 중 일반 클릭 일시정지 선택 가능 |
| 통계 | 시간/일 막대(M4), 시간별 SVG 선 그래프(P15 / W11), 반영률, 카운터 초기화(P1), 통계 표(Q29) |
| 도구 | 진단(P14), 자가 테스트 8항목(P13), 백업(P9), 설정 내보내기/가져오기(N6 / Q4 / W5), CSV(M10), 단축키(M11), 다국어(N14 / P12 / Q20), 테마(P11) |
| 기타 | 탭 인스턴스 잠금(P5), Worker 타이머(P6), 단일 티커(P7), 로그 영속화(P8), 라우트 감시(P16), 버전 확인(P10), 탭 간 동기화(Q5), 쿼터 예측(Q7), 실패 사유(Q8), 이벤트 알림(Q9), Webhook(Q18), 시간대 스케줄(Q23), 저소음 모드(W8) |

> socket `c` 패킷은 **관찰만** 합니다(`S.gameSent`). `seq`/`VP` 위조나 다중 계정 병행은 하지 않습니다.

> 📖 **상세 매뉴얼(번체 중국어)**: [`README.md`](README.md)

## 설치

- **Tampermonkey**: 새 스크립트 → `cc-helper.user.js` 붙여넣기 → `https://claimcountry.world/` 열기
- **Chrome 확장**: `chrome://extensions` → 개발자 모드 → 압축해제된 확장 프로그램 로드 → `extension/` 선택
  - 툴바 아이콘 클릭 → 바로 게임 사이트 열림 (popup 자동 닫힘)
  - 아이콘 우클릭 → 사이트 열기 / GitHub 열기
- **DevTools**: F12 → Console → 스크립트 붙여넣기 → Enter

## 테스트

```bash
node tests/static-check.js   # 정적 검사 (CI)
node tests/dom-test.js       # jsdom 엔드투엔드 (tests/mock.html)
```

## 라이선스

MIT
