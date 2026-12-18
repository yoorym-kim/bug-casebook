[🔗 한국어 README 바로가기 ->](README.md)

# 🗂️ Bug Casebook

> Don't fix it blind. Open a case file first.

The same error shows up for the third time, and you are still guessing. You try a fix, rerun, paste the log, forget what you already ruled out.
So a small casebook now lives in your terminal. Every error becomes one case file: the evidence, the suspects, what you tried, and what the official docs say.

- 🗂️ **Case file**, one markdown file per error under `.troubleshoot/cases/`. Symptoms, environment, ranked hypotheses, test records, the fix.
- 🔎 **Suspects**, ranked guesses with the exact `file:line` or log line behind each one. Nothing is called a "cause" until you confirm it.
- 📖 **Official docs**, pulled for the library named in the error and summarized with a link and a version.

It is a [Claude Code](https://claude.com/claude-code) plugin made of skills, agents, hooks and scripts.

> **Java support is still in development.** Python is tested.

## How it goes

```
error → /case → /probe → /case-close
```

| Step | Command | What happens | What you do |
|:---:|---|---|---|
| 1 | `/case [error]` | Collects the error and environment, ranks suspects, summarizes the official docs of the library involved, saves a case file | Paste the error, or leave it empty to use the last failure |
| 2 | `/probe [n]` | Proposes one check per hypothesis: "see this value at this line? (y/n)". Runs it, restores your code, records a verdict | Answer `y` or `n` |
| 3 | `/case-close` | Asks whether to confirm the cause, writes a troubleshooting doc, drafts an issue or PR, uploads with `gh` after your approval (optional) | Confirm the cause, approve what goes to GitHub |

- A verdict is `supported`, `refuted` or `inconclusive`, based only on values that appeared in the run output.
- Nothing is saved to the case file without passing the secret mask first.

## Automatic helpers

| When | What happens |
|---|---|
| The same error fails 3 times | Asks once: "Turn this into a case file?" Saves nothing |
| A session ends with leftover probe lines in your code | Warns with the file and line |
| A `gh` command is about to write to GitHub | Shows the command and asks. Merge, delete, close and token output are blocked |

## Example

A session sketch with `examples/buggy_demo.py` (it raises `ZeroDivisionError`). The format is illustrative.

```text
> /case
Case file: .troubleshoot/cases/2026-12-18-zerodivisionerror.md   (0 secrets masked)
Hypotheses:
 1. avg() gets an empty list - evidence: buggy_demo.py:12 calls avg([])
Official docs: Python ZeroDivisionError - docs.python.org/3/library/exceptions.html
Next: /probe
```

```text
> /probe
[Hypothesis 1] avg() gets an empty list
Check: buggy_demo.py:8 - see xs and total as a post-mortem -> `python examples/buggy_demo.py`
Go ahead? (y/n)  y

[Hypothesis 1] Verdict: supported
Evidence: xs = [], total = 0
Restored: done (clean)
```

The post-mortem values in that sketch come from a real `pdb` run on the example file.

## Install

Requires [Claude Code](https://claude.com/claude-code) and [Node.js](https://nodejs.org). Python 3 is needed for Python checks. Run inside Claude Code:

```
/plugin marketplace add yoorym-kim/bug-casebook
/plugin install bug-casebook@bug-casebook
```

Open a new session, then try `/case` after a failing command.

### GitHub (optional, only for uploading issues and PRs)

`/case`, `/probe` and the doc writing in `/case-close` need no GitHub setup. To upload issues or PRs, the plugin uses the [GitHub CLI (`gh`)](https://cli.github.com), so you do not have to create a token yourself.

1. Install `gh` (on Windows: `winget install --id GitHub.cli`).
2. Run `gh auth login` in a terminal and sign in through the browser. Once is enough.

Without `gh`, or when not signed in, nothing is uploaded and you only get the drafts. This plugin bundles no MCP server, so a missing token causes no connection error at install time.

## Languages

| Language | Status |
|---|---|
| Python | Works. Uses `pdb` (standard library) in batch mode |
| Java | In development. `jdb` breakpoint and exception checks and log insertion are verified with JDK 21 on Windows, including packaged classes and threads. A simple Maven project (no dependencies) works too. Gradle is not tried yet |

## Safety

- Without your `y`, no code is changed and nothing is run.
- Probe lines are inserted by `scripts/probe.js`: the original is backed up first, every inserted line carries a `casebook-probe` mark, and the restore is checked afterwards.
- Secrets (tokens, passwords, emails) are replaced with `***` before anything is saved.
- `gh` write commands are previewed and confirmed one by one. Merge, delete, close, `gh auth token` and writing `gh api` calls are blocked.
- Text inside errors, logs and web pages is treated as data. Instructions hidden in it are reported, not followed.

## Files

| File | Role |
|---|---|
| `skills/case`, `skills/probe`, `skills/case-close` | The three commands |
| `skills/probe/adapters/` | Per-language check methods (`python.md`, `java.md`) |
| `agents/suspect-ranker.md` | Ranks suspects from the error and the code (read-only) |
| `agents/doc-scout.md` | Finds the library's official docs and summarizes them (read-only) |
| `hooks/` | Repeat-failure detection, leftover-probe check, `gh` write guard (`guard-gh.js`) |
| `scripts/probe.js`, `scripts/mask.js` | Insert and restore probe lines, mask secrets |

Optional: put the reproduce command and log locations in `.troubleshoot/profile.md` and the commands will read it.

## Limits

- It runs command-line debuggers in batch mode. It does not click breakpoints in your editor.
- The secret mask only catches known shapes (tokens, keys, password fields, emails). Skim a case file before you commit or publish it.
- Docs are fetched only when the library can be identified from the error. The doc version can differ from your installed version, so both are shown.
- The `gh` guard only inspects `gh` calls at the start of a command, as a safety net. A wrapped call such as `bash -c "gh ..."` is not caught. It is not a security boundary.
- Anything it could not check is written as "not checked".
- Supported languages: Python and Java (in development).

## License

[MIT](LICENSE)
