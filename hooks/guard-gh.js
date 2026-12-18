// Bash 명령 안의 `gh`(GitHub CLI) 호출을 검사한다.
//   조회(view, list, status ...)는 통과
//   만들기·댓글·수정은 명령을 보여 주고 확인을 받는다
//   병합·닫기·삭제·토큰 출력은 차단한다
// gh 가 없는 명령은 건드리지 않는다. 입력을 못 읽으면 통과시킨다(모든 Bash 호출에 걸리는 hook 이라서).
const READ = new Set(["view", "list", "status", "diff", "checks", "search", "ls", "show"]);
const BLOCK = new Set(["merge", "close", "delete", "lock", "unlock", "archive", "unarchive", "transfer", "rename", "remove", "revoke"]);
const API_FIELD_FLAGS = new Set(["-f", "-F", "--field", "--raw-field", "--input"]);

// 명령 맨 앞(또는 ; && || | ( 줄바꿈 뒤)에 오는 gh 호출만 잡는다. 따옴표 안의 글은 무시한다.
function findGhCalls(command) {
  const calls = [];
  const re = /(^|[;&|(\n]\s*)gh\s+([^\n;&|)]*)/g;
  let m;
  while ((m = re.exec(command)) !== null) {
    const tokens = m[2].trim().split(/\s+/).filter(Boolean);
    if (tokens.length) calls.push(tokens);
  }
  return calls;
}

function judge(tokens) {
  const [group, sub] = tokens;
  const label = `gh ${tokens.slice(0, 3).filter((t) => !t.startsWith("-")).join(" ")}`.trim();
  if (group === "--version" || group === "help" || group === "version") return { kind: "read", label };
  if (group === "auth") {
    if (sub === "token") return { kind: "block", label, why: "토큰 값이 화면에 출력돼요" };
    if (sub === "status") return { kind: "read", label };
    return { kind: "write", label };
  }
  if (group === "api") {
    const i = tokens.findIndex((t) => t === "-X" || t === "--method");
    const method = i >= 0 ? String(tokens[i + 1] || "").toUpperCase() : "GET";
    const hasField = tokens.some((t) => API_FIELD_FLAGS.has(t));
    if (method !== "GET" || hasField) return { kind: "block", label, why: "gh api 로 쓰는 호출은 막아요. gh issue create 같은 전용 명령을 쓰세요" };
    return { kind: "read", label };
  }
  if (sub && BLOCK.has(sub)) return { kind: "block", label, why: "병합·닫기·삭제류는 bug-casebook 에서 쓰지 않아요" };
  if (sub && READ.has(sub)) return { kind: "read", label };
  return { kind: "write", label };
}

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let command = "";
  try {
    command = String(JSON.parse(raw).tool_input.command || "");
  } catch (e) {
    process.exit(0);
  }
  const calls = findGhCalls(command);
  if (!calls.length) process.exit(0);

  const verdicts = calls.map(judge);
  const blocked = verdicts.find((v) => v.kind === "block");
  if (blocked) {
    console.error(`gh 호출을 막았어요: ${blocked.label} — ${blocked.why}. 필요하면 GitHub 화면에서 직접 하세요.`);
    process.exit(2);
  }
  const writes = verdicts.filter((v) => v.kind === "write");
  if (!writes.length) process.exit(0);

  let shown = command.trim();
  if (shown.length > 400) shown = shown.slice(0, 400) + "…(생략)";
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "ask",
        permissionDecisionReason: `GitHub에 씁니다: ${writes.map((w) => w.label).join(", ")}\n${shown}`,
      },
    })
  );
  process.exit(0);
});
