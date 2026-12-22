# MORU 숨 01

가상의 공기청정기를 소개하는 정적 데모와 웹 요청 실습 페이지입니다. 표기된 제품, 가격, 재고와 쇼룸 일정은 예시입니다. 실판매와 결제, 회원 가입은 제공하지 않습니다.

[제품 화면](https://raonl.github.io/moru-xc-lab/) · [XC 검증실](https://raonl.github.io/moru-xc-lab/lab/) · [요청 기록](https://raonl.github.io/moru-xc-lab/requests/) · [조회용 OpenAPI](https://raonl.github.io/moru-xc-lab/openapi.json)

## 사용 방법

1. 제품 화면에서 색상을 선택해 모의 주문을 체험하거나 쇼룸 시간을 선택합니다.
2. XC 검증실의 API Discovery에서 상태 파일, 기본 목록, 상품 번호를 차례로 조회합니다.
3. 요청 기록에서 시각, GET 경로, HTTP 상태와 응답 시간을 확인합니다. 필터를 적용하면 표시된 기록만 JSON으로 저장할 수 있습니다.

| 구분 | 동작 |
| --- | --- |
| 상품, 재고, 쇼룸 | 같은 사이트의 JSON 파일을 읽습니다. 각 조회 버튼은 한 번에 한 건만 요청합니다. |
| 검색 | 상품 목록을 받아 이 탭에서만 검색어를 비교합니다. |
| 로그인, 주문, 예약 | 브라우저 탭 안에서만 상태를 바꿉니다. 계정 정보나 결제 정보를 받지 않습니다. |
| JSON 형식 비교 | 브라우저에서만 구문과 타입을 확인합니다. 서버에 POST를 전송하지 않습니다. |
| 요청 기록 | 현재 탭의 화면 이동과 파일 요청을 최대 100건 보관합니다. 응답 본문과 검색어는 저장하지 않습니다. |

## 정적 파일과 검증 범위

상태 확인은 [health.json](https://raonl.github.io/moru-xc-lab/health.json)을 사용합니다. 파일은 정적 배포의 응답 여부만 보여 줍니다. [상품 상세](https://raonl.github.io/moru-xc-lab/api/products/105.json)는 예제 명세에 포함하고 미리보기 파일은 비교를 위해 제외했습니다.

GitHub Pages 주소로 직접 접속한 결과만으로 XC 보호 여부를 판정할 수 없습니다. 실제 보안 판정에는 해당 경로가 XC를 경유했는지와 콘솔 이벤트가 일치하는지 확인해야 합니다. 이 데모는 부하 생성, 서버 인증, 세션 검증, 스키마 차단을 실행하지 않습니다.

## 로컬 실행

저장소 상위 디렉터리에서 `python -m http.server 8000 --bind localhost`을 실행하고 `http://localhost:8000/moru-xc-lab/`을 엽니다. 별도 빌드나 데이터베이스 없이 사용할 수 있습니다.

## 파일 위치

- 각 화면은 해당 폴더의 `index.html`에 있습니다.
- `assets/`에는 스타일, 화면 동작과 기록 관리 코드가 있습니다.
- `api/`에는 읽기 전용 예제 파일이 있습니다.
- `openapi.json`과 `health.json`은 사이트 루트에 있습니다.

