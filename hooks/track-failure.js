// 실패한 Bash 명령을 에러 문구로 묶어 세고, 같은 에러가 3번째일 때 한 번만 트러블슈팅 노트 정리를 제안한다.
// 아무것도 저장하지 않는다. 카운트만 <cwd>/.troubleshoot/state.json 에 둔다.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const THRESHOLD = 3;
const MAX_ENTRIES = 50;

function collectText(data) {
  const parts = [];
  for (const key of ["error", "tool_response", "tool_result"]) {
    const v = data[key];
    if (typeof v === "string") parts.push(v);
    else if (v && typeof v === "object") {
      for (const k of ["stderr", "stdout", "error", "output", "content"]) if (typeof v[k] === "string") parts.push(v[k]);
    }
  }
  return parts.join("\n");
}

// 숫자·경로·주소 같은 매번 달라지는 부분을 지워서 같은 에러끼리 묶는다.
function signature(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const errLine =
    [...lines].reverse().find((l) => /(error|exception|failed|traceback|not found|cannot|denied)/i.test(l)) ||
    lines[lines.length - 1] ||
    "";
  const norm = errLine
    .replace(/[A-Za-z]:[\\/][^\s'"]+|\/[^\s'"]+/g, "<path>")
    .replace(/0x[0-9a-f]+/gi, "<hex>")
    .replace(/\d+/g, "<n>")
    .toLowerCase()
    .slice(0, 300);
  return norm ? crypto.createHash("sha1").update(norm).digest("hex").slice(0, 12) : "";
}

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let data;
  try { data = JSON.parse(raw); } catch { process.exit(0); }
  if (data.tool_name !== "Bash") process.exit(0);
  const text = collectText(data);
  const sig = signature(text);
  if (!sig) process.exit(0);

  const cwd = data.cwd || process.cwd();
  const dir = path.join(cwd, ".troubleshoot");
  const file = path.join(dir, "state.json");
  let state = { errors: {} };
  try { state = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
  const e = state.errors[sig] || { count: 0, asked: false };
  e.count += 1;
  e.last = new Date().toISOString();
  state.errors[sig] = e;
  const keys = Object.keys(state.errors);
  if (keys.length > MAX_ENTRIES) {
    keys.sort((a, b) => state.errors[a].last.localeCompare(state.errors[b].last));
    for (const k of keys.slice(0, keys.length - MAX_ENTRIES)) delete state.errors[k];
  }
  const ask = e.count >= THRESHOLD && !e.asked;
  if (ask) e.asked = true;
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(state, null, 2));
  } catch {}

  if (ask) {
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PostToolUseFailure",
          additionalContext:
            `[bug-casebook] 같은 에러가 ${e.count}번째 반복됐어요. 사용자에게 한 번만 "같은 에러가 ${e.count}번 반복됐어요. /case 로 트러블슈팅 노트로 정리할까요?"라고 물어보세요. 사용자가 원하지 않으면 다시 묻지 마세요. 사용자 동의 없이 트러블슈팅 노트를 만들지 마세요.`,
        },
      })
    );
  }
  process.exit(0);
});
