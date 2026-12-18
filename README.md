# bug-casebook

에러를 만나면 **사건 파일** 하나에 증거를 모으고, 원인 추정을 순위로 내고, 중단점·로그로 검증하고, 에러에 나온 라이브러리의 **공식 문서**에서 필요한 부분을 발췌하고, 트러블슈팅 문서와 이슈·PR 초안까지 남겨 주는 Claude Code 플러그인이에요.

> **Java 지원은 아직 개발 중이에요.** Python은 이 PC에서 직접 돌려 확인했어요.

## 어떻게 쓰나요

```
에러 발생
  → /case         에러 수집 → 원인 추정(가설 순위) → 라이브러리 공식 문서 발췌 → 사건 파일 저장
  → /probe        가설마다 "이 줄에서 이 값을 볼까요? (y/n)" → 실행 → 자동 원복 → 판정
  → /case-close   트러블슈팅 문서 + 이슈·PR 초안 → 승인 후 GitHub에 올리기
```

| 명령 | 하는 일 |
|---|---|
| `/case [에러]` | 에러(비우면 직전 실패)를 모아 가설 순위와 공식 문서 요약을 `.troubleshoot/cases/`에 저장 |
| `/probe [가설 번호]` | 가설을 중단점·로그로 검증. 승인(`y`)이 있을 때만 실행하고 끝나면 되돌림 |
| `/case-close` | 원인 확정 여부를 묻고 트러블슈팅 문서와 이슈·PR 초안 작성 |

### 규칙

- 원인은 검증하기 전에는 **가설**이라고만 써요. 확정은 사용자가 해요.
- 코드를 고치는 중단점·로그는 승인 뒤에만 넣고, 원본을 백업하고, 끝나면 되돌리고, 되돌렸는지 다시 확인해요.
- 공식 문서는 원문을 옮기지 않고 요약과 링크, 문서 버전을 적어요. 공식 문서를 못 찾으면 못 찾았다고 해요.
- 사건 파일과 문서에 저장하는 글에서 토큰·비밀번호·이메일은 `***`로 가려요.

### 자동으로 도와주는 것

- 같은 에러가 **3번째** 반복되면 "사건 파일로 정리할까요?"라고 한 번만 물어요. 아무것도 저장하지 않아요.
- 세션이 끝날 때 코드에 임시 중단점·로그(`casebook-probe` 표시)가 남아 있으면 경고해요.
- GitHub에 쓰는 동작은 내용을 보여 주고 매번 확인받아요. 병합·삭제·닫기는 막아요.

## 설치

```
/plugin marketplace add yoorym-kim/bug-casebook
/plugin install bug-casebook@bug-casebook
```

로컬 폴더에서 설치하려면 `yoorym-kim/bug-casebook` 대신 폴더 경로를 써요.

### 필요한 것

- **Node.js**: hook과 스크립트가 `node`로 실행돼요.
- **Python 3**: Python 검증에 `pdb`(표준 라이브러리)를 써요.
- **GitHub 토큰**(이슈·PR 올리기를 쓸 때만): GitHub → Settings → Developer settings → Fine-grained personal access tokens에서 만들어요. 대상 저장소만 고르고 Pull requests·Issues는 읽기/쓰기, Contents·Metadata는 읽기만 줘요. 환경 변수 `GITHUB_PERSONAL_ACCESS_TOKEN`에 넣고 Claude Code를 다시 시작해요. 토큰이 없어도 `/case`, `/probe`는 써요.

공식 `github` 플러그인이 같이 설치돼 있으면 같은 서버가 두 번 보일 수 있어요. 둘 중 하나만 쓰세요.

## 사건 파일은 어디에 쌓이나요

프로젝트 안 `.troubleshoot/cases/<날짜>-<에러>.md`에 저장돼요. `.gitignore`에 `.troubleshoot/`를 넣을지 처음에 물어봐요. 공유하고 싶은 사건만 직접 커밋하세요. 선택 사항으로 `.troubleshoot/profile.md`에 재현 명령, 로그 위치를 적어 두면 `/case`와 `/probe`가 읽어요.

## 구성

| 파일 | 하는 일 |
|---|---|
| `skills/case`, `skills/probe`, `skills/case-close` | 위 3개 명령 |
| `skills/probe/adapters/python.md` | Python 검증 방법(`pdb` 배치 실행) |
| `skills/probe/adapters/java.md` | Java 검증 방법(`jdb`). **개발 중** |
| `agents/suspect-ranker.md` | 에러와 코드를 읽어 가설을 근거와 함께 순위로 정리(읽기 전용) |
| `agents/doc-scout.md` | 에러에서 라이브러리를 찾아 공식 문서 요약(읽기 전용) |
| `hooks/track-failure.js` | 같은 에러 3회 반복 감지 |
| `hooks/check-probes.js` | 남은 임시 코드 경고 |
| `hooks/guard-github-write.js` | GitHub 쓰기 직전 확인, 병합·삭제 차단 |
| `scripts/probe.js` | 임시 줄 삽입(백업 포함)과 복원 |
| `scripts/mask.js` | 저장 전 비밀 값 가리기 |
| `.mcp.json` | GitHub MCP |

## 한계

- 에디터의 중단점 버튼을 누르는 게 아니라 명령줄 디버거(`pdb`, `jdb`)를 배치로 실행해서 값을 읽어요.
- 비밀 값 가리기는 알려진 형태(토큰, 키, 비밀번호 항목, 이메일 등)만 잡아요. 공개 저장소에 올리기 전에는 직접 한 번 훑어보세요.
- 공식 문서 발췌는 에러에서 라이브러리를 특정할 수 있을 때만 해요. 문서 버전이 설치 버전과 다를 수 있어서 버전을 같이 적어요.
- Java는 개발 중이에요. 지원 언어는 Python, Java뿐이에요.
- GitHub MCP 도구 이름은 실행할 때 `ToolSearch`로 찾아요. 이름을 미리 정해 두지 않았어요.

## 라이선스

MIT
