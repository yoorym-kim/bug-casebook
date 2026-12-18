[🔗 한국어 README 바로가기 ->](README.md)

# Bug Casebook

> Error troubleshooting: suspect-code analysis, hypothesis checks, official-docs excerpts, written records

A [Claude Code](https://claude.com/claude-code) plugin for errors that keep coming back while the cause is still a guess. One error becomes one troubleshooting note: the error text, the environment, the suspect locations, what was tried, and the fix, all in one file.

- **Troubleshooting note**: one markdown file per error under `.troubleshoot/cases/`. Symptom, environment, hypotheses, check records, fix
- **Suspect-code analysis**: each hypothesis carries its evidence (`file:line` or a log line) and a rank. Nothing is called a "cause" before it is checked
- **Official-docs excerpts**: the relevant part of the official docs for the library named in the error, summarized with a link and a version

Built from skills, agents, hooks and scripts.

> **Java support is in development.** Python is verified by running it.

## How it works

Three commands run in order. Each step adds its result to one note under `.troubleshoot/cases/`. Yellow nodes (👉) mark **where you have to give input**.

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

### How the error gets in

| Where the error happened | What to do |
|---|---|
| A command failed inside Claude Code (run by Claude, or with `!` such as `! python app.py`) | Just type `/case`. The last failure is used automatically |
| You ran it yourself in the editor's regular terminal or another terminal | Paste the whole error (with the traceback) after `/case`. Claude Code cannot see output from that terminal |

- You do not enter the error location. `suspect-ranker` reads the stack trace (`file:line`) inside the error and opens that code to form hypotheses
- Without a stack trace it searches the code for the error message
- Code selected in the editor and breakpoints are not read
- If the same error fails 3 times inside Claude Code, a hook suggests `/case`


Each command announces what it will do and whether you have to act when it starts, and what it did and what comes next when it ends.

```text
▶ [1/3] /case start: turning the error into a troubleshooting note
  Steps: get error → collect environment → rank suspects → fetch official docs → save note
  👉 Your input: none
  · collecting environment…
✔ [1/3] /case done: troubleshooting note saved
  👉 Next: run /probe to check the hypotheses
```

### What you do

Every choice prompt carries the target (hypothesis, `file:line`, values, save path, issue title) and what each choice does inside the prompt itself. Output printed before a prompt can be hidden by the choice window, so the prompt alone is enough to decide.

| When | Input | How |
|---|---|---|
| Start of `/case` | Paste the error (empty uses the last failure) | Typing |
| End of `/case` | Add `.troubleshoot/` to `.gitignore` (only when needed) | Click a choice |
| `/probe` | `Proceed` / `Skip` for each hypothesis | Click a choice |
| `/case-close` ① | Confirm the cause + the fix (one screen). The fix is one of `Let Claude fix it` / `Fix planned` / `Unresolved` | Click a choice, free text allowed |
| `/case-close` ② | Save the doc + whether to upload to GitHub (`Save doc + create issue` is the default recommendation) | Click a choice |
| Right before a GitHub write | Confirm the `gh` command to run | Confirmation prompt |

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
    A["Propose a check<br/>(3 lines)"] --> B{"👉 Proceed /<br/>Skip"}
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
- The verdict rests on values in the run output only. `matches` only means the hypothesis fits the output, not that the cause is confirmed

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

### Doc and issue template, title convention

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

### Command summary

| Step | Command | Output |
|:---:|---|---|
| 1 | `/case [error]` | `.troubleshoot/cases/date-error.md` |
| 2 | `/probe [n]` | Check record and verdict in the note |
| 3 | `/case-close` | `docs/troubleshooting/date-error.md`, issue/PR |

Verdicts: `matches` (output agrees with the hypothesis), `does not match`, `undetermined` (the output alone cannot tell). Only secret-masked content is saved to the note.

## Automatic helpers

| When | What happens |
|---|---|
| The same error fails 3 times in a row | Asks once: "Turn this into a troubleshooting note?" Saves nothing |
| A session ends with leftover probe lines in the code | Warns with the file and line |
| A `gh` command is about to write to GitHub | Shows the command and asks. Merge, delete, close and token output are blocked |

## Example

A session sketch for `examples/buggy_demo.py` (raises `ZeroDivisionError`). The output format is illustrative. The post-mortem values (`xs = []`, `total = 0`) come from an actual `pdb` run on that file.

```text
> /case
Troubleshooting note: .troubleshoot/cases/2026-12-18-zerodivisionerror.md   (0 secrets masked)
Hypotheses:
 1. avg() gets an empty list - evidence: buggy_demo.py:12 calls avg([])
Official docs: not fetched (no third-party library)
Next: /probe
```

```text
> /probe
▶ [2/3] /probe start: checking 1 hypothesis by running it
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔍 Hypothesis 1
   avg() gets an empty list

📍 Where        buggy_demo.py:8
👀 Values       xs, total
🛠 Method       pdb post-mortem (no code change)
▶ Run          python examples/buggy_demo.py
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Check this hypothesis?  [Proceed] / Skip   -> Proceed

✅ Hypothesis 1: matches
   Evidence: xs = [], total = 0
   Restored: done (clean)
```

## Install

- Requirements: [Claude Code](https://claude.com/claude-code), [Node.js](https://nodejs.org), Python 3 for Python checks

```
/plugin marketplace add yoorym-kim/bug-casebook
/plugin install bug-casebook@bug-casebook
```

After installing, open a new session and run `/case` after a failing command.

### GitHub (optional)

`/case`, `/probe` and the doc writing in `/case-close` need no GitHub setup. Only issue and PR upload uses the [GitHub CLI (`gh`)](https://cli.github.com), and no manually created token is needed.

1. Install `gh` (Windows: `winget install --id GitHub.cli`)
2. Run `gh auth login` in a terminal and sign in through the browser (once)

Without `gh`, or when not signed in, the upload step is skipped and only drafts are shown. No MCP server is bundled, so installing causes no connection error.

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
- The secret mask handles only known shapes (tokens, keys, password fields, emails). Review a note yourself before committing or publishing it
- Docs are fetched only when the library can be identified from the error. The doc version can differ from the installed version, so both are shown
- The `gh` guard is a safety net that inspects only `gh` calls at the start of a command. A wrapped call such as `bash -c "gh ..."` is not inspected. It is not a security boundary
- Anything not checked is marked "not checked"
- Supported languages: Python, Java (in development)

## License

[MIT](LICENSE)
