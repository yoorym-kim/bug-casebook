// 세션이 끝날 때 코드에 남은 "casebook-probe" 표시가 있으면 경고한다. 막지는 않는다.
const path = require("path");
const { status } = require(path.join(__dirname, "..", "scripts", "probe.js"));

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let data = {};
  try { data = JSON.parse(raw); } catch {}
  const root = data.cwd || process.cwd();
  let found = [];
  try { found = status(root); } catch { process.exit(0); }
  if (found.length) {
    process.stdout.write(
      JSON.stringify({
        systemMessage:
          `[bug-casebook] 임시로 넣은 중단점·로그가 ${found.length}곳에 남아 있어요: ${found.slice(0, 5).join(", ")}${found.length > 5 ? " 외" : ""}. ` +
          `되돌리려면 node "<플러그인>/scripts/probe.js" restore 를 실행하세요.`,
      })
    );
  }
  process.exit(0);
});
