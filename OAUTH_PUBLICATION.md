# Google OAuth 공개 전환 준비 · 2026-11-30

## 관리자 입력값

| 위치 | 입력 또는 확인 |
| --- | --- |
| Branding · App name | NFC-Album |
| Branding · Application home page | https://robin3025-bit.github.io/NFC-Album-v02-test/integration/studio/ |
| Branding · Application privacy policy link | https://robin3025-bit.github.io/NFC-Album-v02-test/integration/studio/privacy.html |
| Branding · Application terms of service link | https://robin3025-bit.github.io/NFC-Album-v02-test/integration/studio/terms.html |
| Branding · Authorized domains | robin3025-bit.github.io (아래 소유권 절차 참조) |
| Branding · User support email / Developer contact information | 관리자가 소유하고 수신을 확인한 주소를 각각 입력 |
| Clients · Web application | 기존 클라이언트 565864811500-6i7upp4iml1e9n5g4rjllqr38011t1cu.apps.googleusercontent.com |
| Clients · Authorized JavaScript origins | https://robin3025-bit.github.io (경로 및 끝 슬래시 제외. 기존 사용 출처는 확인 후 유지) |
| Clients · Authorized redirect URIs | 현재 브라우저 토큰 흐름에는 추가 URI 없음. 동일 클라이언트의 다른 흐름에서 쓰는 기존 URI는 제거하지 않음 |
| Data Access | https://www.googleapis.com/auth/drive.file |
| APIs & Services | 기존 Google Drive API 활성 상태와 감상용 키의 웹사이트·Drive API 제한 확인 |
| Audience | External → In production. 최종 공개용 프로젝트에서 승인된 운영자가 적용 |

이 값의 홈페이지 및 정책 URL은 현재 배포된 통합 스튜디오 기준이다. 실제 공개 서비스의 정식 주소가 달라지면 홈페이지·정책·출처를 함께 검토한다.

## 권한과 영향

- 웹 코드는 drive.file만 요청하며 이전 승인 범위를 새 요청에 자동 합치는 옵션을 사용하지 않는다. 이 범위는 파일별 읽기·작성·수정 및 공유 설정에 필요한 비민감 권한이다. Drive 전체 읽기·수정, Gmail, OpenID 또는 Google 프로필 scope를 앱에서 요청하지 않는다. 이메일과 권한 식별자는 Drive about에서 읽는다. 감상은 공유 파일을 브라우저 API 키로 읽는다. 콘솔의 다른 OAuth 클라이언트 및 선언된 권한은 관리자가 확인해야 한다.
- 브랜드 검증은 외부 사용자에게 이름과 로고를 표시하기 위한 절차다. drive.file만 사용하는 현 코드에는 민감·제한 권한 추가 심사 또는 제한 권한 보안 평가 요건이 적용되지 않는다. 프로젝트 내 다른 클라이언트가 그러한 권한을 요청하면 결론이 달라진다.
- Google의 top private domain 기준과 Public Suffix List를 적용하면 robin3025-bit.github.io가 후보이다. 같은 Google 계정에 프로젝트 Owner 또는 Editor 권한을 부여하고 Search Console에서 https://robin3025-bit.github.io/ URL-prefix 소유자 확인을 먼저 시도한다. HTML 태그 또는 파일 검증은 해당 호스트의 루트 게시 권한이 필요할 수 있다. 통합 경로의 URL-prefix 확인만으로 OAuth 검증에 통과하는지는 Google Verification Center에서 확인한다. 호스트가 거절되거나 루트를 제어할 수 없으면 관리자가 보유한 도메인으로 매핑하는 방안을 검토한다. 사이트 생성이나 주소 이전을 이 작업에서 수행하지 않았다.
- 게시 버튼이 비활성 상태라면 실제 콘솔에서 올바른 프로젝트와 클라이언트를 선택했는지, Audience가 External과 Testing인지, 계정에 OAuth 설정 쓰기 권한이 있는지, Branding 필수 필드와 Verification Center의 보류 항목을 확인한다. 앱 게시와 브랜드 게시 버튼은 별개다. 실제 콘솔 상태와 비활성 원인은 이번 작업에서 확인하지 않았다.
- 현재 코드는 기존 사이트와 같은 클라이언트를 사용한다. Audience 변경은 프로젝트 단위로 적용된다. Google 정책에 따라 최종 운영과 테스트 프로젝트를 분리하고, 새 프로젝트나 클라이언트로 전환하기 전에 drive.file의 기존 앨범·미디어 접근 및 수정이 유지되는지 확인한다. 공개 감상 URL은 기존 경로와 파일 ID 및 키를 보존한다. 주소 이전이나 기존 OAuth 클라이언트 교체는 별도 작업으로 검증한다.
- 공개 운영 전에 실제 운영자 정보와 개인정보 권리 행사에 사용할 비공개 연락처를 확정해 공개 문서에 넣는다. 국내 적용 요건과 외부 서비스 관련 공시 항목은 운영자 사실관계에 따라 확인한다. 이후 테스트 사용자 목록에 없는 개인 Google 계정으로 연결, 신규 저장과 기존 앨범 수정, 로그아웃 감상 및 기존 NFC 주소를 확인한다. Workspace의 외부 앱 차단이나 Advanced Protection 정책은 운영 상태에서도 적용될 수 있다.

## 공식 자료

- [Drive 권한 분류](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- [OAuth 게시 정책](https://support.google.com/cloud/answer/15549945)
- [OAuth 프로덕션 정책](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance)
- [브랜드 검증 절차](https://developers.google.com/identity/protocols/oauth2/production-readiness/brand-verification)
- [브라우저 토큰 모델](https://developers.google.com/identity/oauth2/web/guides/use-token-model)
- [Google API 사용자 데이터 정책](https://developers.google.com/terms/api-services-user-data-policy)
- [Search Console 소유권 확인](https://support.google.com/webmasters/answer/9008080)
- [개인정보 보호법 제30조](https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1006185717)
