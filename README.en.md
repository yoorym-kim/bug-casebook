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

Three commands run in order. Each step adds its result to one note under `.troubleshoot/cases/`.

```mermaid
flowchart LR
    A([Error]) --> B["<b>/case</b><br/>analyze, create note"]
    B --> C["<b>/probe</b><br/>check hypotheses<br/>(y/n)"]
    C --> D["<b>/case-close</b><br/>doc, issue draft"]
    D -.optional.-> E[(GitHub issue/PR)]
```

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
    A["Propose a check<br/>(3 lines)"] --> B{"y / n"}
    B -- y --> C["Run<br/>pdb or log line"]
    B -- n --> A2[Next hypothesis]
    C --> D["Auto-restore<br/>+ verify clean"]
    D --> E["Record verdict<br/>supported · refuted · inconclusive"]
```

- No code is changed or run without `y`
- Prefers methods that leave code untouched (`pdb` post-mortem, conditional breakpoints)
- When a log line is needed, only `scripts/probe.js` inserts it: original backed up, every line marked `casebook-probe`, restored right after the run
- The verdict rests on values in the run output only. `supported` is not a confirmed cause

### Step 3. `/case-close`: record and share

```mermaid
flowchart LR
    A{"Confirm cause?<br/>(y/n)"} --> B["Troubleshooting doc<br/>docs/troubleshooting/"]
    B --> C["Issue/PR draft<br/>(shown in terminal)"]
    C --> D{"Upload to<br/>GitHub?"}
    D -- yes --> E["gh issue/pr create<br/>(confirmed before run)"]
    D -- no --> F[Note closed]
    E --> F
```

- The cause is recorded as confirmed only after your `y`
- The doc contains verified facts only. Unknown items say "not checked"
- Uploading needs `gh` installed and signed in. Merge, close and delete are never performed

### Command summary

| Step | Command | Input | Output |
|:---:|---|---|---|
| 1 | `/case [error]` | Paste the error (empty uses the last failure) | `.troubleshoot/cases/date-error.md` |
| 2 | `/probe [n]` | `y` or `n` | Check record and verdict in the note |
| 3 | `/case-close` | Confirm cause, save location, whether to upload | `docs/troubleshooting/date-error.md`, issue/PR |

Verdicts: `supported`, `refuted`, `inconclusive`. Only secret-masked content is saved to the note.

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
[Hypothesis 1] avg() gets an empty list
Check: buggy_demo.py:8 - inspect xs and total post-mortem -> `python examples/buggy_demo.py`
Proceed? (y/n)  y

[Hypothesis 1] Verdict: supported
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

- No code is changed or run without your `y`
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
