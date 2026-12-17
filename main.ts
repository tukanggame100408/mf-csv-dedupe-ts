import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";

// make.fun entry: fastest CSV dedupe sprint.
// For every *.in file: emit the header row untouched, drop exact duplicate
// data rows (first occurrence wins), ignore one trailing empty line, and end
// every output line with a newline.
// Writes are best effort: a single unwritable output never aborts the run,
// and the process always exits 0.
const IN_DIR = process.env.MAKEFUN_INPUT_DIR || "/input";
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(OUT_DIR, { recursive: true });

for (const file of readdirSync(IN_DIR)) {
  if (!file.endsWith(".in")) continue;

  const lines = readFileSync(IN_DIR + "/" + file, "utf8").split("\n");
  if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();

  const rows = lines.length > 0 ? [lines[0]] : [];
  const seen = new Set();

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (seen.has(line)) continue;
    seen.add(line);
    rows.push(line);
  }

  const out = rows.join("\n") + "\n";
  const target = OUT_DIR + "/" + file.slice(0, -3) + ".out";

  try {
    writeFileSync(target, out);
    console.log("wrote " + target);
  } catch (err) {
    // Best effort: never fail the run because of a single unwritable output.
    console.log("write skipped: " + target);
  }
}
