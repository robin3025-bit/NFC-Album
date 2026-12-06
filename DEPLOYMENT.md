# NFC-Album 저장소와 배포

## 저장소 및 브랜치

- 정식 원격: `https://github.com/robin3025-bit/NFC-Album.git`
- `main`: 안정 버전. 이 저장소에서 직접 Pages 배포가 연결돼 있지 않으며, 이번 정리에서도 변경하지 않는다.
- `develop`: 후속 개발 통합 브랜치. 로컬 개발 커밋을 push해 집·회사에서 이어서 작업한다. 작업용 `codex/*` 브랜치는 보존한다.
- 별도 원격 테스트 저장소: `https://github.com/robin3025-bit/NFC-Album-v02-test.git`. 이 저장소의 `main`은 정식 저장소의 `main`과 별개의 배포용 브랜치다.

## 현재 실제 배포 경로

- 통합 테스트 주소: `https://robin3025-bit.github.io/NFC-Album-v02-test/integration/studio/`
- 배포 소스: 정식 저장소 작업본의 `studio/` 등 필요한 공통 파일을 테스트 저장소 `site/integration/` 패키지에 동기화한다. 테스트 Pages 저장소와 정식 원본은 서로 다른 저장소다.
- 빌드: 테스트 저장소의 `build-test-pages.mjs`가 정적 파일을 `_site/`에 복사한다. `DRIVE_BROWSER_KEY` Actions secret은 빌드 시 `config.js`의 빈 `browserKey` 슬롯에만 주입한다. 비밀값을 소스나 문서에 기록하지 않는다.
- 배포: 테스트 저장소의 `.github/workflows/deploy-pages.yml` `workflow_dispatch`를 기본 브랜치에서 실행한다. GitHub Actions가 빌드하고 Pages artifact를 업로드한 뒤 `github-pages` 환경으로 게시한다. Pages 원본은 GitHub Actions다.
- 기능 작업의 일반 흐름은 정식 저장소 `develop`에 커밋·push, 필요한 변경을 승인된 절차로 테스트 저장소에 패키징한 후 사용자가 배포를 요청하면 수동 workflow 실행이다. push만으로 사이트를 배포하지 않는다. 운영 주소·실제 서비스 데이터는 이 테스트 배포와 분리된다.

## 인증 및 설정

- GitHub 원격 인증은 현재 사용자 기기의 Git Credential Manager/시스템 Git 자격 증명을 사용한다. 저장소에는 비밀번호·PAT를 두지 않는다. 다른 기기는 개인 계정의 승인된 GitHub 로그인과 권한으로 HTTPS 원격을 인증한다.
- 앱의 제작자 로그인은 Google Identity Services OAuth 브라우저 토큰 흐름이며 기존 웹 OAuth 클라이언트와 `drive.file` 범위를 사용한다. 서버에 OAuth 클라이언트 비밀이나 토큰을 저장하지 않는다.
- Drive 업로드·앨범 JSON 저장 및 앨범 소유자 불러오기는 브라우저에서 수행한다. 공개 감상은 링크 공유된 Drive 파일과 API 요청을 사용한다.
- 테스트 Pages 빌드에 필요한 제한된 브라우저 API 키는 테스트 저장소 GitHub Actions repository secret `DRIVE_BROWSER_KEY`에 있다. 이는 브라우저에 전달되는 공개 식별자이므로 키 자체가 비밀은 아니며, 웹사이트/API 제한으로 보호한다. 실제 값은 이 문서, Git, 채팅에 복사하지 않는다.
- Google Cloud OAuth 허용 출처, 테스트 사용자/공개 상태, Drive API, API 키 제한은 기존 클라우드 설정에서 관리한다. 본 문서화 작업은 해당 설정을 변경하지 않았다.

## 로컬 확인

정식 저장소 폴더에서 `node serve.mjs`를 실행하고 `http://127.0.0.1:8765/`를 연다. 이는 브라우저 미리보기용 정적 서버이며 운영·Pages 배포가 아니다. Drive/OAuth 실제 동작에는 Google Cloud에 이미 등록된 출처와 계정 설정이 필요하다.

## 안전 및 범위

- 미배포 코드는 정식 저장소의 `develop`에 보존하고, 공개 운영 버전 `main`은 별도 승인 전까지 유지한다.
- 통합 테스트 Pages 배포는 공개 접근이 가능하지만 정식 운영 사이트가 아니다. 테스트 콘텐츠만 사용하고 링크 공유 범위를 이해한 뒤 저장한다.
- OAuth 비밀, 토큰, 실제 앨범·개인 콘텐츠 및 Actions secret 값은 Git이나 문서에 넣지 않는다.
