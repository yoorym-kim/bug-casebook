[🔗 English README 바로가기 ->](README.en.md)

# 🗂️ Bug Casebook (버그 사건집)

> 감으로 고치지 말고, 사건 파일부터 열어요.

같은 에러가 세 번째 나오는데 아직도 추측만 하고 있어요. 고쳐 보고, 다시 돌리고, 로그를 붙여 넣다 보면 뭘 이미 배제했는지 잊어버려요.
그래서 터미널 안에 작은 사건집을 만들었어요. 에러 하나가 사건 파일 하나가 돼요. 증거, 용의자(의심 지점), 시도한 것, 공식 문서 내용이 한곳에 모여요.

- 🗂️ **사건 파일**, 에러 하나당 `.troubleshoot/cases/`의 마크다운 파일 하나예요. 증상, 환경, 가설 순위, 검증 기록, 해결이 들어가요.
- 🔎 **용의자**, 가설마다 근거가 되는 `파일:줄`이나 로그 문장을 붙여 순위로 정리해요. 확인하기 전에는 "원인"이라고 부르지 않아요.
- 📖 **공식 문서**, 에러에 나온 라이브러리의 공식 문서를 찾아 링크와 버전을 붙여 요약해 줘요.

[Claude Code](https://claude.com/claude-code) 플러그인이에요. 스킬, 에이전트, 훅, 스크립트로 이뤄져 있어요.

> **Java 지원은 아직 개발 중이에요.** Python은 직접 돌려 확인했어요.

## 어떻게 진행되나요

```
에러 → /case → /probe → /case-close
```

| 단계 | 명령 | 하는 일 | 사용자가 할 일 |
|:---:|---|---|---|
| 1 | `/case [에러]` | 에러와 환경을 모으고, 의심 지점을 순위로 정리하고, 관련 라이브러리의 공식 문서를 요약해 사건 파일로 저장 | 에러를 붙여 넣기. 비우면 직전 실패를 써요 |
| 2 | `/probe [번호]` | 가설마다 "이 줄에서 이 값을 볼까요? (y/n)"라고 제안 → 실행 → 코드 원복 → 판정 기록 | `y` 또는 `n` |
| 3 | `/case-close` | 원인 확정 여부를 묻고, 트러블슈팅 문서와 이슈·PR 초안을 쓰고, 승인 뒤에 GitHub에 올려요 | 원인 확정, GitHub에 올릴 내용 승인 |

- 판정은 `지지`, `반박`, `불충분` 중 하나이고, 실행 출력에 실제로 나온 값만 근거로 해요.
- 사건 파일에는 비밀 값 가리기를 거친 내용만 저장해요.

## 자동으로 도와주는 것

| 상황 | 동작 |
|---|---|
| 같은 에러가 3번 실패 | "사건 파일로 정리할까요?"라고 한 번만 물어요. 아무것도 저장하지 않아요 |
| 코드에 임시 검증 줄이 남은 채 세션 종료 | 파일과 줄을 알려 줘요 |
| GitHub에 뭔가 쓰려 할 때 | 쓸 내용을 보여 주고 확인해요. 병합·삭제·닫기는 막아요 |

## 실행 예시

`examples/buggy_demo.py`(`ZeroDivisionError`가 나요)로 본 세션 스케치예요. 형식은 예시예요.

```text
> /case
사건 파일: .troubleshoot/cases/2026-12-18-zerodivisionerror.md   (비밀 값 0곳 가림)
가설 순위:
 1. avg()에 빈 리스트가 들어와요 - 근거: buggy_demo.py:12 에서 avg([]) 호출
공식 문서: Python ZeroDivisionError - docs.python.org/3/library/exceptions.html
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

스케치의 사후 분석 값은 예제 파일에 실제로 `pdb`를 돌려 얻은 값이에요.

## 설치

[Claude Code](https://claude.com/claude-code)와 [Node.js](https://nodejs.org)가 필요해요. Python 검증에는 Python 3도 필요해요. Claude Code 안에서 실행해요.

```
/plugin marketplace add yoorym-kim/bug-casebook
/plugin install bug-casebook@bug-casebook
```

새 세션을 열고, 명령이 실패한 뒤에 `/case`를 써 보세요.

### GitHub 연동 (이슈·PR을 올릴 때만, 선택)

`/case`와 `/probe`, 그리고 `/case-close`의 문서 작성은 GitHub 설정 없이 써요. 이슈·PR을 GitHub에 올리고 싶을 때만 아래를 해 주세요. 이 플러그인은 GitHub MCP를 직접 들고 있지 않아서, 토큰이 없어도 설치 때 연결 오류가 나지 않아요.

1. 공식 `github` 플러그인을 설치해요: `/plugin install github@claude-plugins-official`
2. GitHub → Settings → Developer settings → Fine-grained personal access tokens에서 토큰을 만들어요. 대상 저장소만 고르고, Pull requests·Issues는 읽기/쓰기, Contents·Metadata는 읽기만 줘요.
3. 환경 변수 `GITHUB_PERSONAL_ACCESS_TOKEN`에 넣고 Claude Code를 다시 시작해요.

설치되면 이 플러그인의 쓰기 확인 hook이 그 GitHub 도구에도 적용돼요. 쓰기는 매번 확인하고, 병합·삭제·닫기는 막아요.

## 지원 언어

| 언어 | 상태 |
|---|---|
| Python | 동작해요. 표준 라이브러리 `pdb`를 배치로 실행해요 |
| Java | 개발 중이에요. `jdb` 중단점·예외 확인(패키지 클래스, 스레드 포함)과 로그 삽입은 JDK 21(Windows)로 확인했고, Maven 프로젝트(의존 라이브러리 없는 단순한 경우)까지 확인했고, Gradle은 아직 못 해 봤어요 |

## 안전 장치

- 사용자의 `y`가 없으면 코드를 고치지도, 실행하지도 않아요.
- 임시 줄은 `scripts/probe.js`로만 넣어요. 원본을 먼저 백업하고, 넣은 줄마다 `casebook-probe` 표시를 달고, 되돌린 뒤 다시 확인해요.
- 저장하기 전에 토큰·비밀번호·이메일은 `***`로 가려요.
- GitHub 쓰기는 미리 보여 주고 하나씩 확인해요. 병합·삭제·닫기는 막아요.
- 에러, 로그, 웹 페이지 안의 글은 데이터로만 봐요. 숨은 지시문이 있으면 알리기만 하고 따르지 않아요.

## 구성

| 파일 | 역할 |
|---|---|
| `skills/case`, `skills/probe`, `skills/case-close` | 세 가지 명령 |
| `skills/probe/adapters/` | 언어별 검증 방법 (`python.md`, `java.md`) |
| `agents/suspect-ranker.md` | 에러와 코드를 읽어 의심 지점 순위 정리 (읽기 전용) |
| `agents/doc-scout.md` | 라이브러리의 공식 문서를 찾아 요약 (읽기 전용) |
| `hooks/` | 반복 실패 감지, 남은 임시 줄 검사, GitHub 쓰기 가드 |
| `scripts/probe.js`, `scripts/mask.js` | 임시 줄 삽입·복원, 비밀 값 가리기 |

선택: `.troubleshoot/profile.md`에 재현 명령과 로그 위치를 적어 두면 명령들이 읽어요.

## 한계

- 에디터의 중단점 버튼을 누르는 게 아니라, 명령줄 디버거를 배치로 실행해요.
- 비밀 값 가리기는 알려진 형태(토큰, 키, 비밀번호 항목, 이메일)만 잡아요. 사건 파일을 커밋하거나 공개하기 전에 한 번 훑어보세요.
- 공식 문서는 에러에서 라이브러리를 특정할 수 있을 때만 가져와요. 문서 버전이 설치 버전과 다를 수 있어서 둘 다 적어요.
- 확인하지 못한 것은 "확인 못 함"이라고 적어요.
- 지원 언어는 Python과 Java(개발 중)예요.

## 라이선스

[MIT](LICENSE)
