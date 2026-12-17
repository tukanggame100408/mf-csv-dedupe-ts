import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";

// Dedupe every *.in file in the input dir, preserving first-seen order.
// Env-aware so the harness can relocate the mount points.
const IN_DIR = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const IN_SUFFIX = ".in";
const OUT_SUFFIX = ".out";

mkdirSync(OUT_DIR, { recursive: true });

for (const name of readdirSync(IN_DIR)) {
  if (!name.endsWith(IN_SUFFIX)) continue;

  const lines = readFileSync(IN_DIR + "/" + name, "utf8").split("\n");
  if (lines[lines.length - 1] === "") lines.pop();

  const base = name.slice(0, -IN_SUFFIX.length);
  const dest = OUT_DIR + "/" + base + OUT_SUFFIX;

  // empty input: nothing to dedupe, emit an empty file instead of "undefined".
  if (lines.length === 0) {
    writeFileSync(dest, "");
    continue;
  }

  // last occurrence of any duplicate is dropped; first occurrence wins.
  // The header line is always emitted and never participates in the set.
  const seen = new Set<string>();
  const out: string[] = [lines[0]];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (seen.has(line)) continue;
    seen.add(line);
    out.push(line);
  }

  try {
    writeFileSync(dest, out.join("\n") + "\n");
  } catch (err) {
    // one unwritable output must not abort the rest of the batch.
    process.stderr.write(`skip ${base}: ${(err as Error).message}\n`);
  }
}
