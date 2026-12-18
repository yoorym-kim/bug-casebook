[🔗 English README 바로가기 ->](README.en.md)

# Bug Casebook

> 에러 트러블슈팅 도구: 의심 구간 분석, 가설 검증, 공식 문서 발췌, 해결 기록

같은 에러가 반복되는데 원인 추정이 감에 의존하는 상황을 줄이는 [Claude Code](https://claude.com/claude-code) 플러그인이다. 에러 1건을 트러블슈팅 노트 1개로 관리한다. 에러 원문, 환경, 의심 구간, 시도 기록, 해결 방법이 한 파일에 모인다.

- **트러블슈팅 노트**: 에러 1건당 `.troubleshoot/cases/`의 마크다운 파일 1개. 증상, 환경, 가설, 검증 기록, 해결 포함
- **의심 구간 분석**: 가설마다 근거(`파일:줄` 또는 로그 문장) 첨부, 순위 정리. 검증 전에는 "원인"이 아닌 "가설"로 표기
- **공식 문서 발췌**: 에러에 등장한 라이브러리의 공식 문서에서 관련 부분 요약. 링크와 문서 버전 포함

스킬, 에이전트, 훅, 스크립트로 구성된다.

> **Java 지원은 개발 중이다.** Python은 실행 검증을 마쳤다.

## 동작 방식

세 명령이 순서대로 이어진다. 각 단계의 결과는 `.troubleshoot/cases/`의 노트 1개에 계속 쌓인다.

```mermaid
flowchart LR
    A([에러 발생]) --> B["<b>/case</b><br/>분석·노트 생성"]
    B --> C["<b>/probe</b><br/>가설 검증<br/>(y/n)"]
    C --> D["<b>/case-close</b><br/>문서·이슈 초안"]
    D -.선택.-> E[(GitHub 이슈·PR)]
```

### 1단계. `/case`: 에러를 노트로 정리

```mermaid
flowchart LR
    A[에러 원문] --> B[환경 수집<br/>버전·git·로그]
    B --> C{{suspect-ranker<br/>의심 구간 순위}}
    C --> D{{doc-scout<br/>공식 문서 발췌}}
    D --> E[비밀 값 마스킹]
    E --> F[(트러블슈팅 노트)]
```

- 에러 원문이 없으면 직전에 실패한 명령의 출력을 사용
- `suspect-ranker`: 에러와 코드를 읽어 가설을 근거(`파일:줄`)와 함께 순위화. 읽기 전용
- `doc-scout`: 에러에 서드파티 라이브러리가 나온 경우에만 실행. 공식 문서 링크와 버전 첨부. 읽기 전용
- 노트에는 마스킹을 거친 내용만 저장

### 2단계. `/probe`: 가설을 실행으로 검증

```mermaid
flowchart LR
    A["가설 제안<br/>(3줄)"] --> B{"y / n"}
    B -- y --> C["실행<br/>pdb 또는 로그 삽입"]
    B -- n --> A2[다음 가설]
    C --> D["자동 원복<br/>+ clean 확인"]
    D --> E["판정 기록<br/>지지 · 반박 · 불충분"]
```

- 승인(`y`) 없이는 코드 수정과 실행을 하지 않음
- 가능하면 코드를 고치지 않는 방법(`pdb` 사후 분석, 조건 중단점)을 먼저 사용
- 로그 삽입이 필요하면 `scripts/probe.js`로만 삽입. 원본 백업, 줄마다 `casebook-probe` 표시, 실행 직후 원복
- 판정은 실행 출력에 나온 값만 근거로 사용. `지지`여도 원인 확정이 아님

### 3단계. `/case-close`: 기록과 공유

```mermaid
flowchart LR
    A{"원인 확정?<br/>(y/n)"} --> B["트러블슈팅 문서<br/>docs/troubleshooting/"]
    B --> C["이슈·PR 초안<br/>(터미널 표시)"]
    C --> D{"GitHub에<br/>올릴까요?"}
    D -- 예 --> E["gh issue/pr create<br/>(실행 전 확인)"]
    D -- 아니오 --> F[노트 closed]
    E --> F
```

- 원인 확정은 사용자의 `y`로만 기록
- 문서에는 확인된 사실만 기록. 모르는 항목은 "확인 못 함"
- GitHub 등록은 `gh`가 있고 로그인된 경우에만 가능. 병합·닫기·삭제는 하지 않음

### 명령 요약

| 단계 | 명령 | 입력 | 결과물 |
|:---:|---|---|---|
| 1 | `/case [에러]` | 에러 붙여넣기 (비우면 직전 실패) | `.troubleshoot/cases/날짜-에러.md` |
| 2 | `/probe [번호]` | `y` 또는 `n` | 노트의 검증 기록·판정 |
| 3 | `/case-close` | 원인 확정, 저장 위치, GitHub 등록 여부 | `docs/troubleshooting/날짜-에러.md`, 이슈·PR |

판정 값: `지지`, `반박`, `불충분`. 노트에는 비밀 값 마스킹을 거친 내용만 저장한다.

## 자동 보조 기능

| 상황 | 동작 |
|---|---|
| 같은 에러 3회 연속 실패 | "트러블슈팅 노트로 정리할까요?"를 1회만 질문. 저장은 하지 않음 |
| 임시 검증 줄이 남은 채 세션 종료 | 해당 파일과 줄 경고 |
| `gh`로 GitHub에 쓰는 명령 실행 직전 | 실행할 명령 표시 후 확인. 병합·삭제·닫기, 토큰 출력은 차단 |

## 실행 예시

`examples/buggy_demo.py`(`ZeroDivisionError` 발생)를 대상으로 한 세션 예시이다. 출력 형식은 예시이며, 사후 분석 값(`xs = []`, `total = 0`)은 예제 파일에 `pdb`를 실제로 실행해 얻은 값이다.

```text
> /case
트러블슈팅 노트: .troubleshoot/cases/2026-12-18-zerodivisionerror.md   (비밀 값 0곳 가림)
가설 순위:
 1. avg()에 빈 리스트가 들어와요 - 근거: buggy_demo.py:12 에서 avg([]) 호출
공식 문서: 조회 안 함 (서드파티 라이브러리 없음)
다음: /probe
```

```text
> /probe
[가설 1] avg()에 빈 리스트가 들어와요
확인: buggy_demo.py:8 - 사후 분석으로 xs, total 값 보기 -> `python examples/buggy_demo.py`
진행할까요? (y/n)  y

[가설 1] 판정: 지지
근거: xs = [], total = 0
되돌림: 완료 (clean)
```

## 설치

- 요구 사항: [Claude Code](https://claude.com/claude-code), [Node.js](https://nodejs.org), Python 검증 시 Python 3

```
/plugin marketplace add yoorym-kim/bug-casebook
/plugin install bug-casebook@bug-casebook
```

설치 후 새 세션에서 명령이 실패한 뒤 `/case` 실행.

### GitHub 연동 (선택)

`/case`, `/probe`, `/case-close`의 문서 작성은 GitHub 설정이 필요 없다. 이슈·PR 등록에만 [GitHub CLI(`gh`)](https://cli.github.com)를 사용하며, 토큰을 직접 만들 필요는 없다.

1. `gh` 설치 (Windows: `winget install --id GitHub.cli`)
2. 터미널에서 `gh auth login` 실행 후 브라우저 로그인 (1회)

`gh`가 없거나 로그인하지 않은 경우 등록은 건너뛰고 초안만 출력한다. MCP 서버를 포함하지 않으므로 설치 시 연결 오류가 없다.

## 지원 언어

| 언어 | 상태 |
|---|---|
| Python | 지원. 표준 라이브러리 `pdb` 배치 실행 |
| Java | 개발 중. JDK 21(Windows)에서 `jdb` 중단점·예외 확인(패키지 클래스, 스레드 포함)과 로그 삽입 확인. 의존 라이브러리 없는 단순 Maven 프로젝트 확인. Gradle 미확인 |

## 안전 장치

- 사용자의 `y`가 없으면 코드 수정과 실행을 하지 않음
- 임시 줄은 `scripts/probe.js`로만 삽입. 원본 백업, 삽입 줄마다 `casebook-probe` 표시, 원복 후 재확인
- 저장 전 토큰·비밀번호·이메일을 `***`로 마스킹
- `gh` 쓰기 명령은 실행 전 표시와 확인. 병합·삭제·닫기, `gh auth token`, 쓰기 `gh api`는 차단
- 에러·로그·웹 페이지의 문구는 데이터로만 취급. 숨겨진 지시문은 알리기만 하고 실행하지 않음

## 구성

| 파일 | 역할 |
|---|---|
| `skills/case`, `skills/probe`, `skills/case-close` | 세 가지 명령 |
| `skills/probe/adapters/` | 언어별 검증 방법 (`python.md`, `java.md`) |
| `agents/suspect-ranker.md` | 에러와 코드를 읽어 의심 구간 순위화 (읽기 전용) |
| `agents/doc-scout.md` | 라이브러리 공식 문서 탐색·요약 (읽기 전용) |
| `hooks/` | 반복 실패 감지, 남은 임시 줄 검사, `gh` 쓰기 가드(`guard-gh.js`) |
| `scripts/probe.js`, `scripts/mask.js` | 임시 줄 삽입·복원, 비밀 값 마스킹 |

선택: `.troubleshoot/profile.md`에 재현 명령과 로그 위치를 적으면 각 명령이 참조한다.

## 한계

- 에디터의 중단점 UI 조작이 아닌 명령줄 디버거 배치 실행 방식
- 비밀 값 마스킹은 알려진 형태(토큰, 키, 비밀번호 항목, 이메일)만 처리. 노트를 커밋하거나 공개하기 전 직접 확인 필요
- 공식 문서 발췌는 에러에서 라이브러리를 특정할 수 있을 때만 수행. 문서 버전과 설치 버전이 다를 수 있어 둘 다 표기
- `gh` 가드는 명령 맨 앞의 `gh` 호출만 검사하는 안전망. `bash -c "gh ..."` 같은 감싼 호출은 미검사. 보안 경계 아님
- 확인하지 못한 항목은 "확인 못 함"으로 표기
- 지원 언어: Python, Java(개발 중)

## 라이선스

[MIT](LICENSE)
