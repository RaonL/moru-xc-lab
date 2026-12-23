# MORU · Malicious User Detection 자동 차단 검증

실습용 XC 도메인의 `/lab/mud/`에서 진행한다. 검증실은 같은 호스트에 고정된 정적 JSON 두 개만 GET으로 요청한다. GitHub Pages 직접 주소는 읽기 전용이다. 브라우저가 XC 설정을 바꾸거나 콘솔에 로그인하지 않는다.

| 단계 | 실행할 요청 | 확인할 내용 |
| --- | --- | --- |
| P | 두 파일 각 1회 | 변경 전 모두 HTTP 200과 MORU 표식 |
| A | /api/mud-check.json 1회 | 정책 연결 후에도 정상 경로 통과 |
| S | /api/mud-signal.json 1회 | 시험용 서비스 정책이 명시적으로 거부 |
| B | 필요할 때만 신호 경로 최대 5회 | 같은 IP에 대한 Forbidden access와 Threat Level 변화 |
| C | /api/mud-check.json 1회씩 | 정상 요청의 사용자 완화 조치 |
| R | 두 파일 각 1회 | 정책 복구 후 모두 원본 JSON |

## 01. 변경 전

1. **전용 출발지 IP**를 사용한다. 사내 공용 NAT, 여러 사람이 공유하는 VPN, 다른 사용자가 함께 쓰는 IP에서는 실행하지 않는다. 서비스 정책은 시험 경로에만 적용해도 사용자 완화는 그 IP의 다른 경로까지 영향을 줄 수 있다. 관리용 XC 콘솔은 별도 회선에서 열고 검증실 탭은 유지한다.
2. Web App & API Protection에서 대상 네임스페이스를 선택한다. Manage → Load Balancers → HTTP Load Balancers → 대상 LB의 … → Manage Configuration에서 JSON과 Common Security Controls 설정 화면을 저장한다. 기존 서비스 정책의 연결 방식, 순서, 사용자 식별 방식과 완화 설정도 캡처한다. 백업은 로컬에만 보관한다.
3. 이 절차는 **Apply Namespace Service Policies** 상태이며 Manage → Service Policies → Active Service Policies가 **0건**인 전용 실습 LB를 전제로 한다. 기존 활성 정책이 있거나 연결 방식이 다르면 아래 목록으로 교체하지 않는다. 공유 정책과 네임스페이스 활성 목록은 편집하지 않는다.
4. User Identifier가 Client IP Address, Malicious User Detection이 Enable인지 확인한다. Malicious User Mitigation And Challenges → Policy Based Challenge → View Configuration에서 연결된 정책과 Rules를 확인한다. 이번 기준은 Low가 JavaScript Challenge, Medium이 CAPTCHA Challenge, High가 Block Temporarily다. 기존 로그인 규칙, WAF, 경로 재작성, 봇 정책은 유지한다.
5. 검증실에서 **기준 조회 · 2건**을 한 번 누른다. 원본 표식은 MORU-MUD-CHECK-1과 MORU-MUD-SIGNAL-1이다. 둘 다 정상일 때 진행한다. Overview → Security → 해당 LB → Security Monitoring → Requests에서 시간과 xc_id를 대조하고 Client IP를 기록한다. Malicious Users에서 같은 IP의 기존 위험도와 별도 수동 차단 유무를 확인한다. 이미 완화 중이면 중단한다.

## 02. 신호 경로에만 시험 정책 연결

1. Manage → Service Policies → Service Policies → Add Service Policy. 이름은 `moru-mud-deny`로 한다. 같은 이름이 이미 있으면 덮어쓰지 않는다. 해당 LB에만 연결할 신규 정책이다.
2. Server Selection은 Any Server, Select Policy Rules는 Custom Rule List → Configure → Add를 선택한다. 규칙 이름은 `mud-signal-only`, Action은 Deny, **Log Rule Evaluation은 체크 해제**한다. 관찰 모드에서는 실제 거부가 일어나지 않는다. Malicious User Mitigation Action은 기본 처리를 유지한다. Skip Processing을 선택하지 않는다.
3. Clients → Source IP Match → IP Prefix List에 앞에서 확인한 시험용 공인 IPv4 한 개를 /32로 입력한다. IPv6면 단일 /128을 지원하는지 확인한다. 현재 주소가 불확실하면 작업을 중단한다. Servers의 Exact Values에는 시험용 도메인만 입력한다. 프로토콜과 슬래시는 제외한다.
4. Request Match → HTTP Method는 GET, HTTP Path → Configure → Add → **Exact Values**는 `/api/mud-signal.json`으로 지정한다. URL 전체나 쿼리, 재작성된 원본 경로, /api/ 접두어를 넣지 않는다. 정상 대조 파일과 /login은 규칙에 포함하지 않는다. 경로 → 규칙 → 규칙 목록을 각각 Apply한 뒤 Add Service Policy로 저장한다.
5. 대상 HTTP LB의 Manage Configuration → Edit Configuration → Common Security Controls → Service Policies → Apply Specified Service Policies → Configure에서 아래 두 정책을 순서대로 선택한다. **두 번째 정책이 보이지 않으면 저장하지 않는다.** 기존 목록이 0건인 실습 환경에 한하며, 다른 환경의 기존 접근 통제 목록을 대체하면 안 된다.

| 순서 | 정책 | 용도 |
| --- | --- | --- |
| 1 | moru-mud-deny | 시험 IP의 GET 신호 한 경로만 거부 |
| 2 | ves-io-shared/ves-io-allow-all | 시험 조건에 해당하지 않는 나머지 요청을 기존처럼 처리 |

정책의 첫 일치에서 평가가 끝난다. 허용 정책이 앞에 있으면 거부 규칙에 도달하지 못하며, 거부 정책만 붙이면 불일치 요청까지 기본 거부될 수 있다. Apply → Save HTTP Load Balancer. 저장값을 다시 확인한다. **Manage Active Service Policies에 추가하지 않는다.**

6. 검증실 02 확인란을 체크한다. **정상 경로 확인 · 1건**을 한 번 누른다. 원본 JSON이 아니면 전송을 중단하고 즉시 04로 원복한다.
7. **거부 확인 · 1건**을 한 번 누른다. Security Monitoring → Security Analytics → Events → Service Policy에서 시각, IP, 경로, xc_id를 대조한다. 시험 정책의 Deny가 확인돼야 두 번째 확인란에 체크한다. 거부 응답 자체는 MUD 성공 증거가 아니다.
8. Malicious Users → 해당 IP → Timeline에서 새 활동과 위협 등급을 확인한다. High이면 바로 03으로 간다. 그렇지 않으면 **추가 신호 · 최대 5건**을 한 번만 누른다. 직렬로 1초 이상 간격을 두며 중지할 수 있다. 횟수는 시험 한도다. High가 보장되는 임계값은 아니다. 반영을 기다린 뒤 다시 조회한다. 반복 전송이나 수동 Block User로 대신하지 않는다.

## 03. 자동 차단 판정

1. **정상 대조 · 1건**을 한 번 누른다. 차단 중일 수 있으므로 검증실을 새로고침하지 않는다. 콘솔에서 Last 15 minutes 또는 시험 시각을 포함하는 범위를 선택하고 Refresh한다. Malicious Users에서 해당 IP의 등급과 시각, 신호 발생 뒤의 활동을 캡처한다.
2. Requests에서 Client IP 및 시각으로 좁히고 정상 대조 행을 펼친다. 재작성 전후 경로와 req_params의 xc_id를 확인한다. 차단 응답의 Support ID가 있다면 전체 req_id와도 대조한다. Information의 Malicious Users → action과 rsp_code_details를 캡처한다. Requests 표본이 없으면 한 번 더 정상 대조를 실행하고 새 xc_id를 사용한다. 예전 요청의 로그를 연결하지 않는다.
3. 해당 행의 **JSON 한 건**을 같은 C 요청에 붙여 넣고 **JSON 대조**를 누른다. 원문은 브라우저에서만 처리한다. 클라이언트 정보가 포함된 원문은 공개 저장소에 올리지 않는다. 같은 IP, 시험 시점 High, 수동 조치 없음까지 확인한 경우에만 03 확인란을 체크한다. 자동 판독이 불가능하면 요청의 Information 화면을 증적으로 보관한다.

| 정상 경로의 요청 로그 | 판정 |
| --- | --- |
| MUM_BLOCK_TEMPORARILY | 시험 IP와 시각, 요청 식별값, 원본 JSON 미수신, High 기록이 맞고 수동 차단이 없으면 자동 일시 차단 확인 |
| MUM_JAVASCRIPT_CHALLENGE 또는 MUM_CAPTCHA_CHALLENGE | 챌린지 동작 관측. High 자동 차단은 미확인 |
| MUM_NONE | 이 요청의 사용자 완화 없음. 403과 via_upstream이면 원본 응답 |
| HTTP 코드, Support ID 또는 점수만 있음 | 판정 보류. WAF나 다른 정책의 거부인지 추가 확인 |

High가 없다면 정확한 서비스 정책 거부 기록, IP 변경 여부, 적용된 탐지 설정의 Forbidden Activity와 임계값, 수집 지연을 점검한다. 동일한 출발지의 여러 이벤트가 있어도 설정과 평가 구간에 따라 결과는 달라진다. High인데 MUM_NONE이면 시점과 IP, 당시 적용된 완화 정책, 예외와 Skip Processing 여부를 재확인한다. 기존 정책을 강제로 바꾸지 않는다.

## 04. 원복

1. 검증실 전송을 멈추고 결과 JSON과 콘솔 화면을 저장한다. JSON의 설정 관련 확인란은 사용자가 체크한 내용이다.
2. 같은 LB의 Common Security Controls → Service Policies를 백업값 **Apply Namespace Service Policies**로 복원하고 저장한다. 두 정책을 차례로 지우지 말고 연결 방식을 한 번에 복원한다. 원래 설정이 달랐다면 반드시 백업값을 따른다.
3. LB 저장값과 기존 MUD 설정을 대조한다. 새로 만든 moru-mud-deny가 어떤 LB에도 연결되지 않았을 때만 삭제한다. 공유 정책은 유지한다.
4. 임시 차단 해제와 위험도 하락을 확인한다. 정책 원복 직후에도 남아 있을 수 있다. 허용 목록 등록이나 MUD 비활성화로 복구를 대신하지 않는다. 검증실 04에서 확인란을 체크하고 **원복 조회 · 2건**을 한 번 누른다. 두 개 모두 원본 JSON이 돌아오면 정상 경로의 Requests에서도 사용자 완화가 없는지 확인하고 최종 JSON을 저장한다.

### F5 공식 문서

- [Service Policy](https://docs.f5.com/distributed-cloud/how-to/app-security/service-policy/)
- [Malicious User Detection and Mitigation](https://docs.f5.com/distributed-cloud/how-to/advanced-security/malicious-users/)
- [Access Logs Reference](https://docs.f5.com/distributed-cloud/reference/access-logs-ref/)

