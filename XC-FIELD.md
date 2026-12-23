# MORU 실습용 XC 검증 절차

XC로 연결된 실습 도메인에서 **모루 홈 → XC 검증실**을 엽니다. 주소 끝은 `/lab/`입니다. 상단에 **XC 실습 주소**가 표시돼야 조회할 수 있습니다. [GitHub Pages 화면](https://raonl.github.io/moru-xc-lab/lab/)은 구성과 장표를 살펴보는 용도입니다. 주소 표시는 실습 호스트 일치만 확인합니다. 실제 처리 결과는 XC 로그에서 확인합니다.

| 항목 | 한 장에서 답할 질문 | 직접 할 일 | 완료에 필요한 증거 |
|---|---|---|---|
| [01 WAF Bot Signature](#bot) | 같은 클라이언트가 Report에서 Block으로 바뀌는가? | 전용 경로에만 시험 정책 연결 | A·B WAF 이벤트, 원본과 차단 응답, 일반 브라우저, 원복 |
| [02 JavaScript 삽입](#tag) | XC를 거친 HTML에 태그가 추가되고 실행되는가? | 기존 삽입 설정 조회 | 원본·XC HTML, Requests, 실행 흔적 |
| [03 API 요청 추적](#api) | 상품 조회와 재고 조회가 각기 다른 요청으로 기록되는가? | 설정 유지 | 세 JSON 본문과 Requests의 세 요청 ID |
| [04 URL Rewrite](#route) | 외부 주소가 같아도 다른 원본 파일로 전달되는가? | 한 경로에 임시 규칙 추가 | BASE → TARGET → BASE와 변환 시점 로그 |
| [05 AI WAF](#ai) | 같은 Medium에서 High와 High + Medium의 조치가 다른가? | 단계별 M0·M1 조회와 이벤트 대조 | 정상 대조, 정책 화면, WAF 이벤트, 원복 기록 |

## 시험 전 공통 준비

- **탭 1**은 모루 검증실, **탭 2**는 실습 LB 설정, **탭 3**은 해당 LB의 Security Monitoring을 엽니다. Windows PowerShell은 01에서만 필요합니다. 검증실에서 정책 또는 단계를 눌러도 XC 설정은 바뀌지 않습니다.
- XC에서 **Web App & API Protection → 대상 Namespace → Manage → Load Balancers → HTTP Load Balancers → 대상 LB → … → Manage Configuration**을 엽니다. 실제 저장된 LB JSON과 연결된 WAF JSON을 사내 승인된 위치에 보관합니다. 화면과 JSON에 인증 정보가 들어갈 수 있습니다. 공개 저장소에 올리지 마세요.
- 라우트의 **순서, 경로 일치 방식, 원본 풀, Host Rewrite Method, Prefix Rewrite, 경로별 WAF 또는 LB 상속, 추가 보안 정책**을 캡처합니다. 이전 보고서의 값과 다르면 지금 저장된 값이 원복 기준입니다. 기존에 같은 전용 경로가 있거나 다른 사람이 함께 변경 중이면 추가하지 않습니다.
- 아래 설정 예시는 GitHub Pages의 프로젝트 경로가 `/moru-xc-lab/`이고 외부 공개 경로는 `/`인 환경을 전제로 합니다. 설정 위치나 표시명은 콘솔 버전에 따라 달라질 수 있습니다. 정확 경로와 라우트별 정책을 지정할 수 없으면 전역 정책으로 시험 범위를 넓히지 마세요.
- 한 번에 한 항목만 변경합니다. **기준 파일 불일치, 정상 브라우저 장애, 예상 밖 경로 매칭**이 발생하면 후속 시험을 멈추고 해당 항목의 원복 절차로 이동합니다.

<a id="bot"></a>
## 01 · WAF Bot Signature

이 시험에서는 WAF가 표준 `curl.exe` 요청을 의심 봇으로 분류하는지 확인합니다. 분류가 확인된 경우에 한해 **같은 요청 유형에서 Suspicious Bot 조치 한 가지**를 바꿉니다. 고급 Bot Defense 서비스, 사용자 행동 분석, 계정 탈취 방어 효과는 이 시험에서 평가하지 않습니다.

| 단계 | 시험 조건 | 검증실에서 누를 항목 | 판정 기준 |
|---|---|---|---|
| P | 기존 라우트 | **변경 전 → 1회 조회** | HTTP 200, JSON 식별값 일치 |
| A | Suspicious Bot = Report | **Report → PowerShell 명령 복사** 후 한 번 실행 | 기준 JSON, `curl`, `suspicious`, `action=report` |
| B | Suspicious Bot = Block | **Block → PowerShell 명령 복사** 후 한 번 실행 | 같은 분류, `action=block`, Support ID와 `req_id` 전체 일치 |
| C | Block 유지 | **정상 대조 → 1회 조회** | 일반 브라우저에서 기준 JSON 수신 |
| R | 임시 경로 제거 | **원복 → 1회 조회** | P와 같은 기준 JSON, 원래 설정 대조 |

### 1. P에서 기준 응답 확보

1. **01 WAF Bot Signature → 설정·원복 순서 보기**를 열고 공통 준비 단계의 백업을 확인합니다.
2. **P 변경 전 → 1회 조회**를 누릅니다. 브라우저는 실습 도메인의 `GET /api/xc-bot.json`에 요청 식별자 `xc_id`를 붙여 한 번 조회합니다.
3. HTTP 200, `service=MORU`, `marker=MORU-BOT-CONTROL-1`이 모두 맞아야 합니다. HTML 응답, 404, 접속 장애가 보이면 여기서 멈추고 Pages 배포와 기존 전달 경로를 확인합니다.

### 2. 기존 정책에서 시험 전용 WAF 준비

1. **Manage → App Firewall**에서 현재 유효한 WAF를 열어 저장값과 상속값을 기록합니다. **Add App Firewall** 또는 화면에 제공되는 복제 기능으로 사용하지 않는 이름의 정책을 만듭니다. 아래 예시 이름은 `moru-bot-check`입니다. 기존 이름을 재사용하거나 공유 정책을 직접 수정하지 않습니다.
2. 시험용 정책의 **Enforcement Mode**를 **Blocking**으로 고정합니다. **Signature-Based Bot Protection → Custom**을 선택합니다. **Suspicious Bot → Report**로 지정합니다. 원래 Default였다면 현행 F5 기본 동작에 맞춰 **Malicious Bot → Block**, **Good Bot → Report**로 시작합니다. 기존 Custom이면 해당 두 분류의 유효값을 유지합니다.
3. 두 단계에서 Security Policy, AI 적용 여부, 위험도 기준, 서명 튜닝과 예외, 차단 응답 형식을 동일하게 유지합니다. **Save and Exit** 후 정책을 다시 열어 확인합니다. 정책을 만드는 것만으로 LB에 적용되지는 않습니다.

### 3. 한 개의 GET 경로에만 연결

**대상 LB → Manage Configuration → Edit Configuration → Routes → Configure → Add Item → Simple Route**에서 다음 값을 확인합니다.

| 필드 | 지정 또는 유지할 값 |
|---|---|
| HTTP Method | GET |
| Path Match | 전체 경로 일치 옵션인 Path 또는 Exact, `/api/xc-bot.json` |
| Query Parameters | 시험용 `xc_id` 값과 무관하게 경로가 매칭되고 쿼리는 보존되도록 확인 |
| Origin Pools, Host Rewrite Method | 기존에 P를 처리한 GitHub Pages 라우트와 동일하게 유지 |
| Advanced Options → Request/Response Manipulation | 경로 전체가 매칭되므로 Enable Prefix Rewrite의 교체값을 `/moru-xc-lab/api/xc-bot.json`으로 지정 |
| Advanced Options → Security → Web Application Firewall | **App Firewall → moru-bot-check** 선택, 그 밖의 보안 설정 유지 |
| 순서 | 이 요청을 먼저 처리할 수 있도록 기존 포괄 규칙 바로 위에 배치 |

`/`를 매칭하는 기존 규칙의 교체값 `/moru-xc-lab/`만 복사하면 정확 경로 매칭에서 파일명이 사라질 수 있습니다. 최종 전달 경로에 프로젝트명이 두 번 붙지 않는지도 확인합니다.

1. 열린 각 단계의 **Apply**를 누르고 최상위에서 **Save and Exit**까지 완료합니다. 적용 상태와 저장된 경로 순서를 다시 봅니다.
2. **별도 브라우저 탭**에서 같은 실습 도메인의 `/api/xc-bot.json`을 한 번 열어 기준 JSON을 확인합니다. HTML이나 다른 파일이 나오면 즉시 6번의 원복으로 이동합니다. 이때 검증실의 P 기록은 덮어쓰지 않습니다.

### 4. A에서 Report와 분류 확인

1. **A Report → PowerShell 명령 복사**를 눌러 Windows PowerShell에서 검토 후 한 번 실행합니다. 명령은 현재 실습 도메인으로 정상 파일 한 건을 요청합니다. 기존 브라우저의 User-Agent를 조작하지 않습니다.
2. 응답 **본문의 처음부터 마지막 `MORU-XC|…` 줄까지** 선택해 **PowerShell 결과 입력 → 응답 기록**에 넣습니다. 입력 명령과 `PS C:\…>` 프롬프트는 빼세요. 붙여 넣기는 브라우저의 입력 칸에서만 합니다. DevTools 콘솔은 필요 없습니다.
3. **Overview → Security → 대상 HTTP LB → Security Monitoring → Security Analytics → Events**에서 **WAF** 이벤트를 선택합니다. KST 시각과 요청 경로로 범위를 좁히고 **Event Details → JSON**에서 `req_params`의 `xc_id=XC1-A-…`를 대조합니다. 경로에는 `/moru-xc-lab/` 접두사가 보일 수 있습니다.
4. 모루에서 **WAF JSON 대조**로 개별 JSON 파일을 선택하거나, **XC 원문 JSON 붙여넣기 → 이 요청 대조**를 사용합니다. 인증 헤더, 쿠키, IP와 불필요한 개인정보를 먼저 지웁니다. 아래 필드와 해당 요청의 식별자는 그대로 둡니다.

| XC 원문 필드 | A에서 확인할 값 | B에서 확인할 값 |
|---|---|---|
| `sec_event_type`, `method` | `waf_sec_event`, GET | 동일 |
| `original_authority` 또는 `authority`, `req_path`, `req_params` | 실습 호스트, 기준 파일, A의 `xc_id` | 같은 호스트와 파일, B의 `xc_id` |
| `app_firewall_name`, `enforcement_mode` | 시험용 정책, Blocking | 동일 정책과 모드 |
| `bot_info.name`, `bot_info.classification` | `curl`, `suspicious` | 동일 |
| `action` | `report` | `block` |
| `req_id` | 해당 A 요청의 고유 ID | 차단 응답의 Support ID 전체와 일치 |
| `signatures`, `violations`, `risk_score_info.source` | 다른 탐지 혼재 여부와 분류 근거 | 동일하게 검토 |

**A에서 멈춰야 하는 경우**

분류가 다르거나, WAF 이벤트가 없거나, 다른 위반이 섞이면 Block으로 전환하지 않습니다. 기존 파일 확장자 위반과 동시에 보인 `curl` 라벨만으로 봇이 차단 사유였다고 결론 내릴 수 없습니다. `calculated_action`은 권고값입니다. 실제 실행값은 `action`에서 확인합니다. 로그 원본에 정책명이 없으면 라우트의 적용 설정과 해당 시점의 근거를 별도로 확인합니다. 확인이 어려우면 미확인으로 남깁니다.

### 5. B에서 Block 확인 후 C에서 일반 사용자 대조

1. A에서 분류와 조치가 확인된 경우에만 **Manage → App Firewall → moru-bot-check → Edit Configuration**에서 **Suspicious Bot** 한 항목만 **Block**으로 변경합니다. **Save and Exit** 후 저장값과 적용 상태를 확인합니다.
2. **B Block → PowerShell 명령 복사**로 새 요청을 한 번 실행합니다. A 명령을 다시 쓰면 ID가 다릅니다. A와 같은 방식으로 응답과 WAF 이벤트를 연결합니다.
3. 응답이 HTTP 200이어도 차단 페이지일 수 있습니다. **기준 JSON 미수신, Support ID 전체 일치, 같은 봇 분류, `action=block`**을 함께 확인합니다. 별도 차단 응답에 Support ID가 없다면 이 절차에서는 불충분으로 남깁니다.
4. **C 정상 대조 → 1회 조회**를 누릅니다. 같은 조건에서 일반 브라우저는 기준 JSON을 받아야 합니다. 실패하면 즉시 원복합니다.

### 6. 원복과 장표 저장

1. **대상 LB → Edit Configuration → Routes**에서 직접 만든 `GET /api/xc-bot.json` 한 건만 제거합니다. 기존 라우트 순서와 기존 WAF 상속·연결, 풀, Host Rewrite가 백업과 같은지 확인하고 **Apply → Save and Exit**까지 완료합니다.
2. 저장된 구성을 다시 읽습니다. 다른 사용자의 동시 변경 사항을 통째로 덮어쓰지 않습니다. 이번에 만든 정책이 다른 곳에서 참조되지 않는 경우에만 해당 정책을 정리합니다.
3. **R 원복 → 1회 조회**의 HTTP 200과 기준 JSON을 P와 대조합니다. 새 탭에서 홈도 정상인지 확인합니다. R은 HTTP 확인 버튼입니다. XC 설정 복구는 위 1번과 2번에서 수행합니다.
4. 확인한 항목에만 체크합니다. A·B의 이벤트, 시험 경로의 적용 전과 제거 후 화면, C·R 응답을 내부 증적으로 보관합니다. 한 장에는 B의 봇 분류와 action이 함께 보이는 부분을 잘라 첨부하면 됩니다. **결과 JSON**과 **이 항목 PPTX**를 각각 저장합니다.

<a id="tag"></a>
## 02 · JavaScript 삽입

1. 실습 LB에서 현재 `/lab/`을 처리하는 라우트의 **Advanced Options → Bot Defense & Risk Management Javascript Injection**을 읽습니다. 예상 구성은 **Insert JavaScript Tag = Enable**, `Before <script> tag`, 같은 출처의 `/assets/xc-injection-test.js`, **Tag Attributes → ID = 88888**입니다. 실습에서는 설정을 변경하지 않습니다. 검증실에 뜬 배너는 접어도 되지만 닫지 마세요.
2. **A 원본 → 원본 읽기** 한 번으로 GitHub Pages의 같은 버전 원문에 해당 태그가 없는지 확인합니다. 브라우저의 교차 출처 정책 등으로 직접 조회가 되지 않으면 [공개 원본](https://raonl.github.io/moru-xc-lab/lab/)의 HTTP 응답 HTML을 파일에 저장한 뒤 **원본 HTML 파일**로 선택합니다. 렌더링이 끝난 Elements 화면은 기준 원문으로 쓰지 않습니다.
3. **B XC 응답 → XC 원문 조회** 한 번으로 삽입 태그가 모루의 `site.js` 앞에 한 개 있는지 확인합니다. **Security Monitoring → Requests**에서 KST, `/lab/`, `xc_id`가 같은 행의 상세 JSON을 **Requests JSON 대조**로 연결합니다.
4. **C 실행 확인 → 실행 확인** 한 번으로 현재 문서의 태그와 배너가 생성한 Shadow DOM을 확인합니다. 원문 삽입과 브라우저 실행을 따로 기록합니다. 설정 변경이 없음을 확인합니다.
5. 장표에는 Network에서 XC 응답 내 ID와 스크립트가 있는 부분을 첨부합니다. 태그만 있고 배너가 없으면 JS 파일 HTTP 상태, 실제 `src` 경로, 브라우저의 CSP 오류를 먼저 확인합니다. 이 결과는 사용자 지정 스크립트 실행 범위에 한합니다.

<a id="api"></a>
## 03 · API 요청과 XC 액세스 로그

1. 별도 설정 변경 없이 **Security Monitoring → Requests**를 열고 검증 시각이 포함된 범위로 맞춥니다.
2. **A 상품 101**, **B 상품 105**, **C 재고 105**에서 각 **1회 조회**를 한 번씩 누릅니다. 순서대로 `/api/products/101.json`, `/api/products/105.json`, `/api/stock/105.json`을 확인합니다.
3. 각각 검증실에 표시된 `xc_id`를 복사합니다. Requests에서 해당 시각과 `req_path`를 기준으로 좁힌 뒤 상세 JSON에서 `req_params`까지 비교합니다. 전환된 경로에는 프로젝트명이 포함될 수 있습니다. **Requests JSON 대조** 또는 **XC 원문 JSON 붙여넣기 → 이 요청 대조**로 행마다 원문을 연결합니다.
4. 정상 JSON의 상품 번호와 재고 구조, 세 요청의 고유 `req_id`, `method=GET`, 요청별 `rsp_code`가 맞는지 확인합니다. `sampled` 표시가 있고 특정 요청이 없다면 해당 행을 미확인으로 유지합니다. 시간을 넓혀 다시 조회해도 없으면 수집 범위를 확인합니다.
5. 장표에는 세 경로의 Requests 목록을, 별도 증적에는 원문을 남깁니다. 요청 수집과 API Discovery 학습은 판정이 다릅니다. 신규 엔드포인트 학습 여부는 **API Endpoints → Current → 해당 경로 → Discovery Source**에서 따로 확인합니다. 원복할 설정은 없습니다.

<a id="route"></a>
## 04 · URL Rewrite

| 단계 | 브라우저에서 조회할 경로 | 기대하는 응답의 marker |
|---|---|---|
| A 변경 전 | `/xc-check/route.json` | `MORU-ROUTE-BASE-1` |
| B 전환 | `/xc-check/route.json` | `MORU-ROUTE-TARGET-1` |
| C 직접 대조 | `/api/xc-route.json` | `MORU-ROUTE-TARGET-1` |
| R 원복 | `/xc-check/route.json` | `MORU-ROUTE-BASE-1` |

1. 원래 규칙을 백업한 뒤 **A → 1회 조회**로 BASE를 확인합니다. 실패하면 변경하지 않습니다.
2. 01과 같은 LB의 Routes에서 GET, 전체 경로 일치 `/xc-check/route.json` 한 건을 임시로 추가합니다. 우선순위는 기존 포괄 규칙 위입니다. 기존 Origin Pool, Host Rewrite, 보안 정책과 상속 설정을 유지합니다.
3. **Advanced Options → Request/Response Manipulation → Enable Prefix Rewrite**에서 경로 전체를 `/moru-xc-lab/api/xc-route.json`으로 교체합니다. 리디렉션을 만들지 않습니다. 단계별 **Apply → Save and Exit** 후 적용을 확인합니다.
4. **B → 1회 조회**로 같은 외부 경로에서 TARGET을 읽고 B의 Requests 로그를 연결합니다. **C → 1회 조회**에서 직접 조회한 대상 파일도 TARGET이어야 합니다. 원본 서버 로그가 없는 경우 응답 식별값, 설정, XC 요청 로그로 확인한 범위까지만 기록합니다.
5. 성공 여부와 관계없이 추가한 라우트만 제거합니다. 기존 설정과 순서를 대조하고 **Apply → Save and Exit**를 완료합니다. **R → 1회 조회**에서 BASE 복귀를 확인합니다. 장표에는 정확 경로와 변환값이 함께 보이는 설정을 첨부합니다.

<a id="ai"></a>
## 05 · 일반 WAF와 AI WAF 비교

모루의 **05 AI WAF 비교**는 보고서의 세 번째 검증 항목입니다. XC 실습 주소에서 `/lab/#ai`를 여세요. 검증실에서는 정책을 조회하거나 바꾸지 않습니다. **각 단계의 확인란은 콘솔에서 저장값을 직접 확인한 뒤** 선택하세요.

### 1. 시험 전 확인

- 실습 LB의 Routes에서 두 경로가 동일한 WAF를 적용받는지 확인합니다. 해당 WAF가 기본 정책이면 다른 상속 경로에도 변경이 반영됩니다. 다른 서비스에서 함께 쓰는 정책은 영향 범위와 적용 시간을 합의한 뒤에만 변경합니다.
- LB와 정책 JSON을 보관하고 **Enforcement Mode**, **Enhance with AI**, **Action By Risk Score**를 기록합니다. 모든 단계에서 Blocking과 시그니처, 예외, 튜닝, 원본 및 라우트를 유지합니다.
- M0은 `GET /moru-control.php`, M1은 `GET /server-info.php`입니다. 둘 다 고정된 검증용 JSON 파일입니다. PHP를 실행하거나 서버 정보를 조회하지 않습니다. M1의 위험 등급은 XC가 판단합니다.

### 2. 단계별 설정과 요청

**Web App & API Protection → 해당 Namespace → Manage → App Firewall → 적용 중인 WAF → Manage Configuration → Edit Configuration**으로 이동합니다. 한 단계씩 저장하고 다시 열어 설정을 확인합니다.

| 단계 | Enhance with AI | Action By Risk Score | 검증실에서 할 일 |
|---|---|---|---|
| A 일반 WAF | 끔 | 적용하지 않음 | M0 1회, M1 1회. 실제 조치를 기준값으로 기록 |
| B AI High | 켬 | High | 같은 순서로 각 1회, M1 위험도와 조치 기록 |
| C AI High + Medium | 켬 | High and Medium | 같은 순서로 각 1회, B와 조치 비교 |
| R 원복 | 시험 전 값 | 시험 전 값 | 기존 설정을 다시 확인한 뒤 M0 1회 |

1. A에서는 **XC에서 Blocking · AI 끔 확인**에 체크하고 **M0 1회 조회**를 누릅니다. HTTP 200과 MORU 검증용 JSON이 일치하면 M1 버튼이 열립니다. 정상 대조가 실패하면 다음 단계로 넘어가지 말고 라우트와 정책을 확인하세요.
2. **M1 1회 조회**를 누릅니다. 표시된 KST 시각과 `xc_id`, 발급된 경우 Support ID를 확인합니다. **HTTP 200이어도 거절 화면이 반환될 수 있습니다.**
3. **Overview → Security → 해당 HTTP LB → Security Analytics → Events → WAF**에서 M1 시각과 `server-info.php`로 좁힙니다. 경로에 `/moru-xc-lab/`이 붙을 수 있습니다. `req_params`의 `xc_id` 또는 거절 화면의 Support ID와 `req_id`를 대조합니다.
4. **Event Details → JSON**에서 이 요청 한 건을 골라 인증 정보, 쿠키 등을 제거합니다. 모루에서 **XC 원문 JSON 붙여넣기 → 이 요청 대조** 또는 **로그 파일 선택**을 이용합니다. WAF 이벤트가 없다면 **Requests**의 해당 JSON으로 경로와 응답만 확인하고 위험도와 조치는 미확인으로 남깁니다.
5. 정책 화면, 요청별 결과, WAF 이벤트를 보관하고 **결과 JSON**으로 저장합니다. 다음 단계에서는 새 요청을 사용하세요. 이전 단계를 다시 조회하면 해당 시점 이후의 기록을 교체합니다. 다른 탭에서는 **저장한 결과 이어서 보기 → 결과 JSON 불러오기**를 이용할 수 있습니다.
6. A에서 마치는 경우에도 R로 바로 이동해 시험 전 설정을 복구합니다. 전체 비교를 마쳤다면 변경 전 화면과 실제 저장값을 대조하고 R에서 **M0 1회 조회** 후 확인한 항목만 체크합니다. 응답만으로 원복을 확정할 수 없습니다.

### 3. 결과 해석

- A는 일반 WAF의 실제 `action`을 기록합니다. `req_risk`가 표시되지 않으면 비워 둡니다. 추천 조치 `calculated_action`과 실제 `action`을 구분합니다.
- 동일한 Blocking 정책에서 세 단계 모두 같은 활성 시그니처 `200100019` 단독 탐지인지 확인합니다. B·C가 모두 `req_risk=medium`이고 B는 정상 JSON과 report 또는 allow, C는 거절 응답과 block 및 일치하는 요청 ID일 때 Medium의 조치 차이를 확인합니다.
- 위험도, 탐지 항목 또는 정책이 달라지면 해당 조건을 그대로 기록합니다. 조치가 같으면 차이 미확인으로 남깁니다. 점수만으로 ML 모델 기여도를 판정할 수 없습니다.
- 기존 비교 파일은 **저장한 결과 이어서 보기**에서 불러올 수 있습니다. 새로고침 전에 설정 체크와 캡처를 따로 보관하세요.

## 증적 저장과 자주 생기는 오류

| 상황 | 처리 방법 |
|---|---|
| 새 검증실이 안 보임 | XC 주소의 `/lab/`에서 새로고침합니다. 기존 결과가 있으면 먼저 저장합니다. `/lab/previous.html`은 기존 실습 화면입니다. |
| `일치하는 로그가 없습니다` | WAF 이벤트와 Requests가 바뀌지 않았는지 봅니다. 실습 호스트, GET 경로, `xc_id`, Support ID가 있으면 전체 `req_id`까지 한 요청을 기준으로 확인합니다. |
| 로그 파일이 여러 건임 | 동일한 요청이 두 번 나타나면 단일 JSON 한 건만 선택합니다. 4 MB 이내 단일 객체, 배열과 줄 단위 JSON을 지원합니다. CSV는 대조할 수 없습니다. |
| 설정은 맞는데 Report와 Block이 같음 | 콘솔 저장값, 정확 경로 우선순위, 라우트 WAF 연결, Enforcement Mode, 봇 분류와 실제 `action`을 순서대로 확인합니다. 근거가 부족하면 체크를 보류합니다. |
| CLI를 다시 실행해야 함 | 이전 자료를 저장하고 **PowerShell 결과 입력 → 새 요청 ID**를 누릅니다. 현재 및 후속 단계 기록이 지워집니다. 같은 ID로 요청을 반복하지 않습니다. |
| 미검증 또는 현장 확인 대기 | 누락된 응답, 로그, 설정·복구 확인을 보완합니다. 화면에서 직접 본 항목만 체크합니다. |

- **+ 장표에 캡처 첨부**에서 민감 정보를 가린 PNG, JPEG 또는 WebP 한 장을 선택합니다. 10 MB 이하, 3,600만 화소 이하입니다. 확대해도 읽을 수 있게 관련 필드만 잘라서 사용합니다. 화면 캡처는 PPTX 내부의 PNG로 삽입됩니다.
- **이 항목 PPTX**는 선택한 한 장, **전체 5장 PPTX**는 미검증 상태까지 포함해 다섯 장을 생성합니다. 제목과 결과표는 편집할 수 있습니다. **결과 JSON**에는 전체 식별자와 선별한 값만 들어가며 원문과 캡처는 포함하지 않습니다. 내부 공유 범위를 확인하세요.
- 원문은 검증실에서 외부로 업로드하지 않습니다. 간단한 요청 이력은 이 탭의 세션에 기록됩니다. 05의 요청값과 선별한 이벤트 필드는 같은 탭에서 복원됩니다. 나머지 결과, 확인 체크와 캡처는 새로고침 전에 저장하세요. **이 항목 초기화**는 XC 설정을 바꾸지 않습니다.
- [F5 WAF와 라우트 연결](https://docs.f5.com/distributed-cloud/how-to/app-security/web-app-firewall/) · [HTTP LB 경로 설정](https://docs.f5.com/distributed-cloud/how-to/app-networking/http-load-balancer/) · [WAF 이벤트 필드](https://docs.f5.com/distributed-cloud/reference/security-events-reference/) · [액세스 로그 필드](https://docs.f5.com/distributed-cloud/reference/access-logs-ref/)

