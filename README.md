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
| WAF 비교 | 선택한 단계와 요청 ID, 검색어 또는 예제 값을 같은 호스트의 GET 쿼리로 한 번 보냅니다. 검색 결과는 받은 상품 목록에서 계산합니다. |
| 로그인, 주문, 예약 | 브라우저 탭 안에서만 상태를 바꿉니다. 계정 정보나 결제 정보를 받지 않습니다. |
| Schema Validation의 JSON 형식 비교 | 브라우저에서만 구문과 타입을 확인합니다. 서버에 POST를 전송하지 않습니다. |
| 요청 기록 | 현재 탭의 화면 이동과 파일 요청을 최대 100건 보관합니다. 응답 본문과 검색어는 저장하지 않습니다. |

## Medium 요청 비교

XC 실습 도메인에서 `/lab/waf/risk/`를 엽니다. GitHub Pages 직접 주소에서는 전송이 잠깁니다. 검증실은 XC 설정을 조회하거나 바꾸지 않습니다. A·B·C·R은 사용자가 확인한 정책을 기록하는 표시입니다.

1. 실습 LB와 WAF 연결, 변경 전 정책 JSON을 보관합니다. 같은 실습 정책에서 Blocking, Custom, 시그니처 정확도, 예외와 튜닝을 일정하게 유지합니다. 각 단계의 저장과 적용을 확인한 뒤 진행합니다.
2. A는 Enhance with AI 해제, B는 High, C는 High + Medium을 사용합니다. 각각 먼저 M0, 이어서 M1을 한 번씩 보냅니다. M0은 `moru-control.php`, M1은 `server-info.php`입니다. 두 파일에는 고정 JSON만 있습니다. PHP 실행, 서버 정보 출력과 원본 요청 재생 기능은 없습니다. 같은 확장자의 M0이 예상대로 응답해야 M1이 열립니다.
3. XC Security Analytics → Events에서 시간, 경로, WAF 유형으로 M1을 찾습니다. JSON 파일을 선택하거나 원문을 붙여 넣습니다. Support ID가 있으면 `req_id`, 없으면 요청 쿼리의 `xc_id`를 대조합니다. 원문은 서버에 업로드하지 않습니다. 실제 조치는 `action`으로 구분하며 `calculated_action`은 권고로만 표시합니다.
4. B와 C에 동일한 활성 시그니처 200100019와 `req_risk=medium`이 관측되는지 확인합니다. 같은 Blocking 정책에서 B는 보고 또는 허용과 정상 파일, C는 차단이 확인될 때만 차등 조치로 표시합니다. A는 관측한 실제 조치를 대조합니다. `req_risk`가 없거나 달라지면 점수나 시그니처 정확도로 추정하지 않습니다. 로그가 없으면 Requests의 경로와 원본 응답을 확인하고 정책 효과는 미확인으로 둡니다.
5. 결과 칸은 최근 시도입니다. 이 탭에서 JSON 저장으로 이번 비교의 요청과 대조 필드를 보관합니다. 수동 기록은 자동 판정에 사용하지 않습니다. 변경 전 설정과 연결을 복구하고 R에서 M0을 한 번 보낸 뒤, 원래 설정 및 정상 응답을 따로 확인합니다.

[F5 WAF 설정](https://docs.f5.com/distributed-cloud/how-to/app-security/web-app-firewall/)과 [이벤트 필드](https://docs.f5.com/distributed-cloud/reference/security-events-reference/)를 참조하세요. 이 검증으로 ML 모델의 호출이나 성능을 판정할 수 없습니다.

## 시그니처 탐지

XC에 연결한 실습 도메인의 `/lab/waf/signatures/`에서 실행합니다. Pages 직접 주소와 다른 호스트는 미리 보기만 제공합니다. 도메인 확인은 잘못된 전송을 줄이는 브라우저 기능입니다. 원본 사이트의 접근 제어를 대신하지 않습니다.

1. XC 콘솔에서 실제 WAF 정책을 적용합니다. 검증실의 A·B·C 선택은 전송 기록에만 쓰입니다. A는 AI 해제, B는 High, C는 High와 Medium입니다.
2. 매 단계에서 S0을 누르고 전용 JSON 응답을 확인합니다. S1~S4는 각각 한 번씩 수동으로 보냅니다. 마지막에 실제 정책을 원복한 뒤 R에서 S0을 한 번 누릅니다. 자동 전송과 일괄 실행 기능은 없습니다.
3. 모든 행은 같은 출처의 `GET /api/waf-check.json`에 고정 예문을 `sample`로 담습니다. 예문은 화면의 참조 번호를 누르면 볼 수 있습니다. 응답은 정적 JSON 파일입니다. 서버와 브라우저가 예문을 실행하거나 HTML로 해석하지 않습니다.
4. Security Analytics → Events에서 해당 WAF 이벤트의 JSON을 내려받아 **XC JSON 불러오기**로 선택합니다. Support ID가 있으면 `req_id`가 일치해야 합니다. 없으면 `req_params` 등에 같은 `xc_id`가 있어야 합니다. 상충하는 단계나 ID, 중복 이벤트, 기존 기록은 건너뜁니다. 파일당 2 MB, 총 8 MB 이내에서 한 번에 30개까지 읽습니다.
5. 결과 칸에서 실제 조치, 위험 등급, 탐지된 ID와 상태를 확인합니다. 로그가 없으면 미확인으로 둡니다. 탭을 닫기 전에 **JSON 저장**으로 현재 비교 기록을 보관합니다. 로그 파일은 서버에 업로드하지 않습니다. 내보낸 결과에는 요청 ID와 정책 이름 등이 포함될 수 있으므로 내부에서만 관리합니다.

| 항목 | 고정 시험 자료 | 대조용 파라미터 시그니처 ID |
| --- | --- | --- |
| S0 | 정상 상품 문구와 응답 표식 | 해당 없음 |
| S1 | 실행 코드가 없는 JSON 데이터 태그 | 200000098, 200001475 |
| S2 | 외부 주소가 없는 빈 프레임 | 200000125 |
| S3 | 가상 카탈로그 조회문 | 200002997 |
| S4 | 숫자 상수 조회문 | 200002620 |

[F5 XC 시그니처 목록](https://docs.f5.com/distributed-cloud/reference/attack-signatures/)의 번호는 비교 후보입니다. 탐지 여부, 실제 ID와 조치는 [보안 이벤트](https://docs.f5.com/distributed-cloud/reference/security-events-reference/)의 `signatures`와 `action`에서 확인합니다. 적용 범위, 예외, 스테이징과 튜닝에 따라 탐지 결과가 달라집니다. [AI 위험도 산정](https://docs.f5.com/distributed-cloud/ves-concepts/ai-powered-risk-scoring/)에서 ML 기여는 별도 증거가 필요합니다. HTTP 상태나 ID 수신만으로 차단 또는 ML 호출을 단정할 수 없습니다.

## WAF 기본 요청 비교

부하 분산기의 HTTPS 주소로 `/lab/waf/`를 엽니다. GitHub Pages 직접 주소는 화면만 확인할 수 있습니다. 탭에서 정책을 선택해도 실제 WAF 설정은 바뀌지 않습니다.

1. 콘솔에서 정책 적용을 확인하고 같은 단계(A 일반, B High, C High + Medium, R 원복)를 표시합니다.
2. 1~6번을 한 번씩 실행합니다. 1~5번은 `api/catalog.json`으로 보내는 GET입니다. 검색어는 `q`, JSON 예제는 `data` 쿼리입니다. 입력한 검색어는 주소와 서버 로그에 남을 수 있으므로 민감한 값은 사용하지 마세요.
3. 6번은 파일 확장자 정책을 확인하는 대조 요청입니다. 사이트에는 실행 파일이 없으며 파일을 열거나 실행하지 않습니다. 원본에서 파일을 찾지 못하면 404가 예상됩니다.
4. 최근 결과 칸을 선택해 상세를 엽니다. `xc_run`, `xc_stage`, `xc_case`, `xc_id`가 요청에 포함됩니다. KST 시각과 경로로 Requests를 찾고 차단 시 Support ID를 Events의 req_id와 대조하세요. GitHub 요청 ID와 자체 비교 ID는 XC의 req_id와 다릅니다.
5. 필요한 경우 콘솔 관측값을 수동 입력하고 기록 반영 후 JSON을 저장합니다. 결과 칸은 최근 시도, JSON은 해당 비교의 보관 중인 시도를 모두 표시합니다. 컬럼 R은 원래 정책에 재연결한 뒤 확인할 때 사용합니다.

정적 원본은 GET 쿼리의 JSON을 파싱하지 않습니다. 형식에 따른 스키마 차단이나 ML 기여 여부는 이 화면의 HTTP 코드만으로 판정할 수 없습니다.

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

