# claimcountry-helper

브라우저 게임 **Claim Your Country**(`https://claimcountry.world/`)용 자동 클릭 도우미입니다. **Tampermonkey 유저스크립트**와 **Chrome MV3 확장**으로 모두 사용할 수 있습니다. 현재 버전 **v8.2**.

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
