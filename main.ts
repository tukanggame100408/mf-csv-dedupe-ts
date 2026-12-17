import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";

// CSV dedupe: for every *.in file, keep the header line as-is, drop exact
// duplicate data rows (first occurrence wins), ignore one trailing empty line,
// and terminate every output line with a newline.
const inDir = "/input";
const outDir = "/output";

mkdirSync(outDir, { recursive: true });

let files = 0;
let written = 0;
let skipped = 0;

for (const f of readdirSync(inDir)) {
  if (!f.endsWith(".in")) continue;

  let raw: string;
  try {
    raw = readFileSync(inDir + "/" + f, "utf8");
  } catch (err) {
    skipped++;
    console.error(`dedupe: cannot read ${f}: ${(err as Error).message}`);
    continue;
  }

  const lines = raw.split("\n");
  if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();

  files++;
  const out: string[] = [];

  if (lines.length > 0) {
    const seen = new Set<string>();
    out.push(lines[0]); // header is always emitted, never deduped
    for (let i = 1; i < lines.length; i++) {
      const row = lines[i];
      if (seen.has(row)) continue;
      seen.add(row);
      out.push(row);
    }
  }

  const target = outDir + "/" + f.slice(0, -3) + ".out";
  try {
    writeFileSync(target, out.join("\n") + "\n");
    written += out.length;
  } catch (err) {
    skipped++;
    console.error(`dedupe: cannot write ${target}: ${(err as Error).message}`);
  }
}

console.log(`dedupe: files=${files} lines_written=${written} skipped=${skipped}`);
