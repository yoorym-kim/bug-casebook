// 트러블슈팅 노트에 저장하기 전 비밀 값을 가린다.
// 사용: node mask.js < 원문 > 마스킹된 글   (바꾼 개수는 stderr 에 "masked=N" 으로 출력)
const RULES = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, "***PRIVATE-KEY***"],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, "***GITHUB-TOKEN***"],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}\b/g, "***GITHUB-TOKEN***"],
  [/\bsk-[A-Za-z0-9_-]{20,}\b/g, "***API-KEY***"],
  [/\bAKIA[0-9A-Z]{16}\b/g, "***AWS-KEY***"],
  [/\bAIza[0-9A-Za-z_-]{30,}\b/g, "***API-KEY***"],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g, "***SLACK-TOKEN***"],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, "***JWT***"],
  [/(Bearer\s+)[A-Za-z0-9._~+\/-]{12,}=*/gi, "$1***"],
  [/(:\/\/[^\s:\/@]+:)[^\s@\/]+(@)/g, "$1***$2"],
  [/((?:password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key|authorization)["']?\s*[:=]\s*["']?)(?!bearer\b)[^\s"',;&]{4,}/gi, "$1***"],
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "***EMAIL***"],
];

function mask(text) {
  let count = 0;
  let out = text;
  for (const [re, rep] of RULES) {
    out = out.replace(re, (...args) => {
      // 앞 규칙이 이미 가린 값("***")은 다시 세거나 바꾸지 않는다.
      if (args[0].includes("***")) return args[0];
      count += 1;
      return typeof rep === "string" ? rep.replace(/\$(\d)/g, (_, i) => args[Number(i)] ?? "") : rep;
    });
  }
  return { text: out, count };
}

module.exports = { mask };

if (require.main === module) {
  let raw = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (c) => (raw += c));
  process.stdin.on("end", () => {
    const { text, count } = mask(raw);
    process.stdout.write(text);
    process.stderr.write(`masked=${count}\n`);
  });
}
