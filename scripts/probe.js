// 코드에 임시 줄(로그·중단점)을 넣고 안전하게 되돌린다.
//   node probe.js add <파일> <줄번호> <넣을 코드>   줄번호 앞에 한 줄 삽입 (원본 백업 + 표시 주석)
//   node probe.js restore [--root <폴더>]           백업한 원본으로 모두 복원
//   node probe.js status [--root <폴더>]            표시가 남은 파일 목록
// 백업 위치: <root>/.troubleshoot/probes/manifest.json 과 파일 사본
const fs = require("fs");
const path = require("path");

const MARK = "casebook-probe";
const COMMENT = { ".py": "#", ".java": "//", ".js": "//", ".ts": "//", ".go": "//", ".rb": "#", ".sh": "#" };

function rootDir(args) {
  const i = args.indexOf("--root");
  return path.resolve(i >= 0 ? args[i + 1] : process.cwd());
}
function dirs(root) {
  const base = path.join(root, ".troubleshoot", "probes");
  return { base, manifest: path.join(base, "manifest.json") };
}
function readManifest(root) {
  const { manifest } = dirs(root);
  return fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, "utf8")) : { files: {} };
}
function writeManifest(root, m) {
  const { base, manifest } = dirs(root);
  fs.mkdirSync(base, { recursive: true });
  fs.writeFileSync(manifest, JSON.stringify(m, null, 2));
}

function add(root, file, lineNo, code) {
  const abs = path.resolve(file);
  const ext = path.extname(abs).toLowerCase();
  const c = COMMENT[ext];
  if (!c) throw new Error(`지원하지 않는 확장자예요: ${ext}`);
  const n = Number(lineNo);
  if (!Number.isInteger(n) || n < 1) throw new Error("줄번호는 1 이상의 정수여야 해요.");
  const text = fs.readFileSync(abs, "utf8");
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(eol);
  if (n > lines.length + 1) throw new Error(`파일은 ${lines.length}줄이에요.`);
  const m = readManifest(root);
  const rel = path.relative(root, abs);
  if (!m.files[rel]) {
    const { base } = dirs(root);
    const backup = path.join(base, "orig", rel);
    fs.mkdirSync(path.dirname(backup), { recursive: true });
    fs.writeFileSync(backup, text);
    m.files[rel] = { backup: path.relative(root, backup) };
    writeManifest(root, m);
  }
  const target = lines[n - 1] ?? "";
  const indent = (target.match(/^[ \t]*/) || [""])[0];
  lines.splice(n - 1, 0, `${indent}${code}  ${c} ${MARK}`);
  fs.writeFileSync(abs, lines.join(eol));
  return `inserted ${rel}:${n}`;
}

function restore(root) {
  const m = readManifest(root);
  const done = [];
  for (const [rel, info] of Object.entries(m.files)) {
    fs.copyFileSync(path.join(root, info.backup), path.join(root, rel));
    done.push(rel);
  }
  fs.rmSync(path.join(root, ".troubleshoot", "probes"), { recursive: true, force: true });
  return done.length ? `restored ${done.join(", ")}` : "nothing to restore";
}

const SKIP = new Set([".git", "node_modules", ".troubleshoot", "__pycache__", ".venv", "venv", "target", "build", "dist"]);
function status(root) {
  const found = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (COMMENT[path.extname(e.name).toLowerCase()]) {
        let t;
        try { t = fs.readFileSync(p, "utf8"); } catch { continue; }
        t.split(/\r?\n/).forEach((l, i) => { if (l.includes(MARK)) found.push(`${path.relative(root, p)}:${i + 1}`); });
      }
    }
  })(root);
  return found;
}

module.exports = { add, restore, status, MARK };

if (require.main === module) {
  const [cmd, ...rest] = process.argv.slice(2);
  const root = rootDir(rest);
  try {
    if (cmd === "add") console.log(add(root, rest[0], rest[1], rest[2]));
    else if (cmd === "restore") console.log(restore(root));
    else if (cmd === "status") {
      const f = status(root);
      console.log(f.length ? f.join("\n") : "clean");
      process.exit(f.length ? 1 : 0);
    } else {
      console.error("사용법: probe.js add|restore|status");
      process.exit(2);
    }
  } catch (e) {
    console.error(`오류: ${e.message}`);
    process.exit(2);
  }
}
