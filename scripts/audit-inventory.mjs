import { execFileSync } from "node:child_process";
import { readFile, mkdir, writeFile } from "node:fs/promises";

const files = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
  { encoding: "utf8" },
).split("\0");
const matches = [];
const patterns = [
  ["unfinished_marker", /\b(TODO|FIXME|not[_ ]implemented)\b/i],
  ["capability_or_configuration_guard", /\b(unavailable|blocked_[a-z_]+|coming_soon)\b/i],
  ["development_fixture", /\b(mock|synthetic)\b/i],
  ["placeholder", /\bplaceholder\b|configured-via-admin/i],
];
for (const file of files) {
  if (
    !/^(apps|packages|scripts)\//.test(file) ||
    !/\.(ts|tsx|mjs|jsonc)$/.test(file) ||
    /tests?\/|\.test\.|\/dist\//.test(file) ||
    file.endsWith("audit-inventory.mjs")
  )
    continue;
  const content = await readFile(file, "utf8");
  content.split("\n").forEach((line, index) => {
    for (const [kind, pattern] of patterns)
      if (pattern.test(line))
        matches.push({ file, line: index + 1, kind, excerpt: line.trim().slice(0, 180) });
  });
}
const result = {
  scope:
    "lexical inventory; configuration error guards and HTML placeholders are not automatically missing functionality",
  matches,
};
await mkdir("evidence/stage15", { recursive: true });
await writeFile("evidence/stage15/source-inventory.json", JSON.stringify(result, null, 2) + "\n");
console.log(
  JSON.stringify({
    matches: matches.length,
    counts: Object.fromEntries(
      patterns.map(([kind]) => [kind, matches.filter((m) => m.kind === kind).length]),
    ),
  }),
);
