// GitHub MCP 호출 직전 검사.
// 읽기 도구(get_/list_/search_ 등)는 통과, 병합·삭제는 차단, 나머지 쓰기는 내용을 보여 주고 확인을 받는다.
// 도구 이름은 "mcp__<서버>__<도구>" 형식이고, 판정은 마지막 "__" 뒤 도구 이름만 본다.
const READ = /^(get|list|search|read|check|find|download)(_|$)|_read$/;
const BLOCK = /(^|_)(merge|delete|remove|close|lock|dismiss|force)(_|$)/;
const PREVIEW_KEYS = ["owner", "repo", "title", "body", "head", "base", "issue_number", "pullNumber", "tag_name", "name", "message", "path"];

function classify(toolName) {
  const tool = toolName.split("__").pop().toLowerCase();
  if (BLOCK.test(tool)) return { kind: "block", tool };
  if (READ.test(tool)) return { kind: "read", tool };
  return { kind: "write", tool };
}

function preview(input) {
  const lines = [];
  for (const key of PREVIEW_KEYS) {
    if (input && input[key] !== undefined && input[key] !== "") {
      let v = typeof input[key] === "string" ? input[key] : JSON.stringify(input[key]);
      if (v.length > 300) v = v.slice(0, 300) + "…(생략)";
      lines.push(`${key}: ${v}`);
    }
  }
  return lines.join("\n") || "(미리볼 항목 없음)";
}

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    console.error("GitHub 호출을 막았어요: 입력을 읽지 못했어요.");
    process.exit(2);
  }
  const name = String(data.tool_name || "");
  const { kind, tool } = classify(name);
  if (kind === "read") process.exit(0);
  if (kind === "block") {
    console.error(`GitHub 호출을 막았어요: ${tool} 는 병합·삭제·닫기류라서 gh-flow에서 쓰지 않아요. 필요하면 GitHub 화면에서 직접 하세요.`);
    process.exit(2);
  }
  const reason = `GitHub에 씁니다: ${tool}\n${preview(data.tool_input)}`;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "ask",
        permissionDecisionReason: reason,
      },
    })
  );
  process.exit(0);
});
