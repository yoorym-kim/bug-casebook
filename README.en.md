[🔗 한국어 README 바로가기 ->](README.md)

# Bug Casebook

> Error troubleshooting: suspect-code analysis, hypothesis checks, official-docs excerpts, written records

A [Claude Code](https://claude.com/claude-code) plugin. When an error shows up, it replaces guessing the cause with one troubleshooting note per error.

- **Suspect-code analysis**: each hypothesis carries its evidence (`file:line` or a log line) and a rank. Nothing is called a "cause" before it is checked
- **Hypothesis checks**: confirms real values with a breakpoint (`pdb`) or a log line, and restores any temporary code automatically
- **Official-docs excerpts**: the relevant part of the official docs for the library named in the error, with a link and a version
- **Written record**: a troubleshooting doc and an issue draft, and a GitHub issue through `gh` if you choose

> **Java support is in development.** Python is verified by running it.

**Contents**: [Overview](#overview) · [Install](#install) · [Getting started](#getting-started) · [Example session](#example-session) · [How each step works](#how-each-step-works) · [Doc and issue template](#doc-and-issue-template-title-convention) · [Safety](#safety) · [Limits](#limits)

## Overview

Three commands, used in order. Yellow nodes (👉) mark **where you have to give input**.

```mermaid
flowchart LR
    X(["Error occurs"]) --> Y{"Where did<br/>it run?"}
    Y -- "Inside Claude Code<br/>(run by Claude, or a ! command)" --> A1["👉 /case<br/>uses the error automatically"]
    Y -- "Editor or other terminal" --> A2["👉 /case + paste the error"]
    A1 --> B["<b>/case</b><br/>analyze, create note<br/>no input"]
    A2 --> B
    B --> C["<b>/probe</b><br/>check hypotheses<br/>👉 choose per hypothesis"]
    C --> D["<b>/case-close</b><br/>doc, issue draft<br/>👉 2 choices"]
    D -.optional.-> E[(GitHub issue/PR)]
    classDef user fill:#fff3bf,stroke:#f08c00,stroke-width:2px,color:#000
    class A1,A2,C,D user
```

| Step | Command | What it does | Output |
|:---:|---|---|---|
| 1 | `/case [error]` | Collects the error and environment, ranks suspect locations, excerpts official docs | `.troubleshoot/cases/date-error.md` |
| 2 | `/probe [n]` | Checks a hypothesis by running it, then restores the code | Check record and verdict in the note |
| 3 | `/case-close` | Confirms cause and fix, writes the doc and issue | `docs/troubleshooting/date-error.md`, issue |

## Install

- Requirements: [Claude Code](https://claude.com/claude-code), [Node.js](https://nodejs.org), Python 3 for Python checks

```text
/plugin marketplace add yoorym-kim/bug-casebook
/plugin install bug-casebook@bug-casebook
```

Open a new session after installing.

### GitHub (optional)

`/case`, `/probe` and the doc writing in `/case-close` need no GitHub setup. Only issue upload uses the [GitHub CLI (`gh`)](https://cli.github.com), and no manually created token is needed.

1. Install `gh` (Windows: `winget install --id GitHub.cli`)
2. Run `gh auth login` in a terminal and sign in through the browser (once)

Without `gh`, or when not signed in, the upload step is skipped and only drafts are shown. No MCP server is bundled, so installing causes no connection error.

## Getting started

Start with `claude` running in the editor's terminal, opened in the project folder that has the error.

1. **Produce the error**: run it inside Claude Code with a leading `!`, such as `! python app.py`, or ask Claude to run it. If the error happened outside Claude Code, skip this step.
2. **Type `/case`**: a note is created. For an error from outside, paste the whole error (with the traceback) after `/case`.
3. **Type `/probe`**: for each hypothesis, pick `Proceed` or `Skip` in the choice window.
4. **Type `/case-close`**: pick the cause and fix, then pick whether to save the doc and upload to GitHub.

### How the error gets in

| Where the error happened | What to do |
|---|---|
| A command failed inside Claude Code (run by Claude, or with `!`) | Just type `/case`. The last failure is used automatically |
| You ran it yourself in the editor's regular terminal or another terminal | Paste the whole error after `/case`. Claude Code cannot see output from that terminal |

- You do not enter the error location. `suspect-ranker` reads the stack trace (`file:line`) inside the error and opens that code to form hypotheses
- Without a stack trace it searches the code for the error message
- Code selected in the editor and breakpoints are not read
- If the same error fails 3 times inside Claude Code, a hook suggests `/case`

### What you do

Every choice prompt carries the target (hypothesis, `file:line`, values, save path, issue title) and what each choice does inside the prompt itself. Output printed before a prompt can be hidden by the choice window, so the prompt alone is enough to decide.

| When | Input | How |
|---|---|---|
| Start of `/case` | Paste the error (not needed for an error that happened inside Claude Code) | Typing |
| End of `/case` | Add `.troubleshoot/` to `.gitignore` (only when needed) | Click a choice |
| `/probe` | `Proceed` / `Skip` for each hypothesis | Click a choice |
| `/case-close` ① | Confirm the cause + the fix (one screen) | Click a choice, free text allowed |
| `/case-close` ② | Save the doc + whether to upload to GitHub (`Save doc + create issue` is the default recommendation) | Click a choice |
| Right before a GitHub write | Confirm the `gh` command to run | Confirmation prompt |

## Example session

A session on `examples/buggy_demo.py` (`avg([])` raises `ZeroDivisionError`). The messages and choice windows follow what the current skills print, with long output shortened. The values (`xs = []`, `total = 0`) come from an actual `pdb` run on that file. The plugin prints its messages in Korean, and they are shown here as they appear.

### 1. Start: produce the error, type `/case`

```text
> ! python examples/buggy_demo.py
Traceback (most recent call last):
  File "examples/buggy_demo.py", line 12, in <module>
    print(avg([]))
  File "examples/buggy_demo.py", line 8, in avg
    return total / len(xs)
ZeroDivisionError: division by zero

> /case
▶ [1/3] /case 시작: 에러를 트러블슈팅 노트로 정리해요
  순서: 에러 확보 → 환경 수집 → 의심 구간 분석 → 공식 문서 조회 → 노트 저장
  👉 사용자 입력: 없음 (끝에서 .gitignore 선택이 있을 수 있어요)

· 환경 수집 중…
· 의심 구간 분석 중 (suspect-ranker)…
· 노트 저장·마스킹 중…
```

(Start banner: "/case start: turning the error into a troubleshooting note. Steps: get error → collect environment → rank suspects → fetch official docs → save note. Your input: none, though a .gitignore choice may appear at the end.")

If `.gitignore` lacks `.troubleshoot/`, a choice window appears.

```text
.gitignore에 .troubleshoot/ 가 없어요. 노트에는 에러 원문과 로그 일부가 들어가서
커밋에 섞이면 안 돼요. 추가할까요?

 ❯ 추가            .gitignore 맨 끝에 .troubleshoot/ 한 줄을 넣어요
   추가하지 않기    .gitignore를 고치지 않아요
```

(Translation: ".gitignore has no .troubleshoot/. The note holds the error text and part of the logs, so it should not end up in a commit. Add it? — Add: puts one `.troubleshoot/` line at the end. Don't add: leaves .gitignore alone.")

```text
✔ [1/3] /case 완료: 트러블슈팅 노트를 저장했어요
트러블슈팅 노트: .troubleshoot/cases/2026-12-18-zerodivisionerror.md   (비밀 값 0곳 가림)
가설 순위:
 1. avg()에 빈 리스트가 들어와요 — 근거: buggy_demo.py:8, buggy_demo.py:12
공식 문서: 서드파티 라이브러리가 없어 조회하지 않았어요
👉 다음: /probe 로 가설을 검증하세요.
```

(Done: note saved, 0 secrets masked. Hypothesis 1: avg() gets an empty list, evidence `buggy_demo.py:8` and `:12`. Official docs not fetched because there is no third-party library. Next: run /probe.)

### 2. Check a hypothesis: `/probe`

```text
> /probe
▶ [2/3] /probe 시작: 가설 1개를 하나씩 실행으로 확인해요
  순서: 가설 제안 → 선택 → 실행 → 자동 원복 → 판정 기록
  👉 사용자 입력: 가설마다 [진행 / 건너뛰기] 선택
```

For each hypothesis, this goes inside the choice window.

```text
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔍 가설 1
   avg()에 빈 리스트가 들어와요

📍 확인할 곳   buggy_demo.py:8
👀 볼 값       xs, total
🛠 방법        pdb 사후 분석 (코드 수정 없음)
▶ 실행         python -m pdb -c "c" -c "p xs" -c "p total" -c "q" examples/buggy_demo.py
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
이 가설을 확인할까요?

 ❯ 진행       pdb 사후 분석으로 xs, total을 확인해요. 코드 수정 없음
   건너뛰기    이 가설은 미검증으로 두고 다음으로 넘어가요
```

(🔍 hypothesis · 📍 where to look · 👀 values to see · 🛠 method · ▶ command to run. Choices: Proceed = check with a `pdb` post-mortem, no code change. Skip = leave unchecked and move on.)

```text
· 가설 1 실행 중…
· 원복·clean 확인 중…
· 노트에 기록 중…

✅ 가설 1: 맞음
   근거: xs = [], total = 0
   되돌림: 완료 (clean)

✔ [2/3] /probe 완료: 가설 1개를 확인했어요 (맞음 1 · 아님 0 · 판단 불가 0 · 건너뜀 0)
  코드 원복: clean 확인
  👉 다음: /case-close 로 원인을 정리하고 기록하세요
```

(`맞음` = matches, `아님` = does not match, `판단 불가` = undetermined, `건너뜀` = skipped, `되돌림` = restored.)

### 3. Record and share: `/case-close`

```text
> /case-close
▶ [3/3] /case-close 시작: 결과를 문서로 남기고 이슈 초안을 만들어요
  순서: 노트 읽기 → 원인·해결 확인 → 문서·초안 작성 → 저장·올리기 선택 → 노트 닫기
  👉 사용자 입력: 선택 2번 (① 원인·해결 ② 저장·올리기)
```

Choice ① (two questions on one screen):

```text
가설 1: avg()에 빈 리스트가 들어와요
근거: buggy_demo.py:8
검증 결과: xs = [], total = 0
이 가설을 원인으로 확정할까요?

 ❯ 확정                검증 결과를 근거로 원인을 확정으로 기록해요
   미확정으로 기록      가설만 남기고 원인은 확정하지 않아요

해결 방법을 골라 주세요
제안 수정: buggy_demo.py:8  return total / len(xs) → 빈 리스트면 0 반환

 ❯ 제가 직접 고치기    buggy_demo.py:8을 고치고 재현 명령을 다시 실행해요. 커밋은 안 해요
   고칠 예정(미적용)   코드는 안 고치고 계획만 기록해요
   미해결             해결 방법을 모른다고 기록해요
```

(Q1: confirm hypothesis 1 as the cause? Confirm / Record as unconfirmed. Q2: pick the fix. "Let Claude fix it" edits `buggy_demo.py:8`, reruns the reproduce command, no commit. "Fix planned" records the plan only. "Unresolved" records that the fix is unknown.)

With `제가 직접 고치기` (let Claude fix it), only the smallest change is made and the `git diff` and rerun result are shown. Then the doc and issue draft are shown **before saving**, and choice ② follows.

```text
저장 위치: docs/troubleshooting/2026-12-18-zerodivisionerror.md
이슈 제목: [Bug] avg()에 빈 리스트를 넘기면 ZeroDivisionError가 발생함
올릴 저장소: yoorym-kim/example
내용 요약: 원인 빈 리스트로 0 나눗셈 · 해결 빈 리스트면 0 반환 · 결과 재실행 성공
어떻게 할까요?

 ❯ 문서 저장 + 이슈 올리기 (추천)   문서를 위 경로에 저장하고 위 저장소에 이슈를 만들어요
   문서만 저장                      GitHub에는 올리지 않아요
   저장하지 않고 끝내기              파일을 만들지 않고 노트를 open으로 둬요
```

(Save doc + create issue (recommended): saves the doc at that path and creates the issue in that repository. Doc only: nothing goes to GitHub. End without saving: no file is created and the note stays open.)

Right before `gh issue create` runs, a hook shows the command and asks once more.

```text
· 문서 저장 중…
· 이슈 올리는 중…

✔ [3/3] /case-close 완료: 기록을 남겼어요
  문서: docs/troubleshooting/2026-12-18-zerodivisionerror.md
  GitHub: https://github.com/yoorym-kim/example/issues/1
  노트 상태: closed
  👉 직접 할 일: 이슈는 GitHub 화면에서 직접 닫으세요(이 플러그인은 닫지 않아요)
```

(Done: record saved. Doc path, issue URL, note state `closed`. Your job: close the issue yourself on GitHub, this plugin never closes it.)

## How each step works

Each step adds its result to one note. Every command announces what it will do and whether you have to act when it starts, and what it did and what comes next when it ends.

### Step 1. `/case`: turn the error into a note

```mermaid
flowchart LR
    A[Error text] --> B[Collect environment<br/>versions, git, logs]
    B --> C{{suspect-ranker<br/>rank suspects}}
    C --> D{{doc-scout<br/>official-docs excerpt}}
    D --> E[Mask secrets]
    E --> F[(Troubleshooting note)]
```

- If no error text is given, the output of the last failed command is used
- `suspect-ranker`: reads the error and code, ranks hypotheses with evidence (`file:line`). Read-only
- `doc-scout`: runs only when the error involves a third-party library. Adds the official-docs link and version. Read-only
- Only secret-masked content is saved to the note

### Step 2. `/probe`: check a hypothesis by running it

```mermaid
flowchart LR
    A["Propose a check"] --> B{"👉 Proceed /<br/>Skip"}
    B -- Proceed --> C["Run<br/>pdb or log line"]
    B -- Skip --> A2[Next hypothesis]
    C --> D["Auto-restore<br/>+ verify clean"]
    D --> E["Record verdict<br/>matches · does not match · undetermined"]
    classDef user fill:#fff3bf,stroke:#f08c00,stroke-width:2px,color:#000
    class B user
```

- No code is changed or run without `Proceed`
- Prefers methods that leave code untouched (`pdb` post-mortem, conditional breakpoints)
- When a log line is needed, only `scripts/probe.js` inserts it: original backed up, every line marked `casebook-probe`, restored right after the run
- The verdict rests on values in the run output only
  - `matches`: the output agrees with the hypothesis. It only means the hypothesis fits, not that the cause is confirmed
  - `does not match`: the output contradicts the hypothesis
  - `undetermined`: the output alone cannot tell

### Step 3. `/case-close`: record and share

```mermaid
flowchart LR
    A{"👉 ① Confirm cause +<br/>the fix"} --> B["Doc and issue draft<br/>shown in terminal"]
    B --> C{"👉 ② Save +<br/>upload to GitHub"}
    C -- upload --> D["gh issue/pr create<br/>👉 confirm before run"]
    C -- doc only --> E[Note closed]
    D --> E
    classDef user fill:#fff3bf,stroke:#f08c00,stroke-width:2px,color:#000
    class A,C,D user
```

- The cause is recorded as confirmed only when you pick `Confirm`
- With `Let Claude fix it`, only the lines cited as evidence for the confirmed hypothesis are changed, as small as possible. The `git diff` is shown, the reproduce command is rerun and its result recorded. Nothing is committed
- The doc and draft are shown **before** anything is saved. You choose to save or upload in ② after reading them
- The doc contains verified facts only. Unknown items say "not checked"
- Uploading needs `gh` installed and signed in. Merge, close and delete are never performed

### Automatic helpers

| When | What happens |
|---|---|
| The same error fails 3 times in a row | Asks once: "Turn this into a troubleshooting note?" Saves nothing |
| A session ends with leftover probe lines in the code | Warns with the file and line |
| A `gh` command is about to write to GitHub | Shows the command and asks. Merge, delete, close and token output are blocked |

## Doc and issue template, title convention

The troubleshooting doc (`docs/troubleshooting/date-error.md`) and the issue body use the same template.

```text
# 🛠 트러블슈팅 기록 (Troubleshooting record)
## 📌 제목 (Title)            [Bug] ...
## 🧩 문제 상황 (Problem)       situation · when · path example · error message
## 🔍 원인 분석 (Cause)         confirmed or not, with evidence
## ✅ 해결 방법 (Fix)
## 🧪 적용 결과 (Result)        result of rerunning
## 🧠 회고 / 인사이트 (Notes)   only what you said
## 📌 추가 참고 링크 (Links)    official-docs link
```

The section headings stay in Korean. The title format is `[Bug] <one sentence: in which environment or task, what happened>`.

- `[Bug] 쿠키인증 방식의 SSE가 크로스도메인 환경에서 쿠키를 꺼내오지 못함`
- `[Bug] DTO builder 분리하는 리팩토링 후, 순환 참조(circular dependency) 에러 발생`

End with the symptom and no period. Key terms may carry the English in parentheses, and the cause is not asserted before it is confirmed. At most 70 characters including the prefix.

## Supported languages

| Language | Status |
|---|---|
| Python | Supported. Runs the standard-library `pdb` in batch mode |
| Java | In development. Verified with JDK 21 on Windows: `jdb` breakpoint and exception checks (including packaged classes and threads) and log insertion. A simple Maven project without dependencies works. Gradle is not verified |

## Safety

- No code is changed or run without your approval (the `Proceed` choice)
- Probe lines are inserted only by `scripts/probe.js`: the original is backed up, every inserted line carries a `casebook-probe` mark, and the restore is verified afterwards
- Tokens, passwords and emails are masked as `***` before saving
- `gh` write commands are shown and confirmed before running. Merge, delete, close, `gh auth token` and writing `gh api` calls are blocked
- Text in errors, logs and web pages is treated as data only. Hidden instructions are reported, not executed

## Files

| File | Role |
|---|---|
| `skills/case`, `skills/probe`, `skills/case-close` | The three commands |
| `skills/probe/adapters/` | Per-language check methods (`python.md`, `java.md`) |
| `agents/suspect-ranker.md` | Reads the error and code, ranks suspect locations (read-only) |
| `agents/doc-scout.md` | Finds and summarizes a library's official docs (read-only) |
| `hooks/` | Repeat-failure detection, leftover-probe check, `gh` write guard (`guard-gh.js`) |
| `scripts/probe.js`, `scripts/mask.js` | Insert and restore probe lines, mask secrets |

Optional: put the reproduce command and log locations in `.troubleshoot/profile.md` and each command reads it.

## Limits

- Runs command-line debuggers in batch mode instead of driving an editor's breakpoint UI
- An error produced outside Claude Code, such as in the editor's regular terminal, has to be pasted in
- The secret mask handles only known shapes (tokens, keys, password fields, emails). Review a note yourself before committing or publishing it
- Docs are fetched only when the library can be identified from the error. The doc version can differ from the installed version, so both are shown
- The `gh` guard is a safety net that inspects only `gh` calls at the start of a command. A wrapped call such as `bash -c "gh ..."` is not inspected. It is not a security boundary
- The messages and choice windows come from skill instructions, so the model can drift from the layout
- Anything not checked is marked "not checked"

## License

[MIT](LICENSE)
