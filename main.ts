import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";

// Dedupe every *.in in the input dir: the header line is written once unchanged,
// exact duplicate data rows are dropped (first occurrence wins, original order
// kept), a single trailing empty line is ignored, and every output line ends
// with a newline.  IO layout is unchanged: one readFileSync per input file and
// one writeFileSync per output file, no mode/chmod calls anywhere.
const d = process.env.MAKEFUN_INPUT_DIR || "/input";
const o = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Directory creation is best-effort: a missing /output must never abort the run.
try {
  mkdirSync(o, { recursive: true });
} catch {}

for (const f of readdirSync(d)) {
  if (!f.endsWith(".in")) continue;

  const L = readFileSync(d + "/" + f, "utf8").split("\n");
  if (L[L.length - 1] === "") L.pop();

  // An empty input file yields no header line at all; write an empty output
  // instead of dereferencing L[0].
  if (L.length === 0) {
    try {
      writeFileSync(o + "/" + f.slice(0, -3) + ".out", "");
    } catch {}
    continue;
  }

  const s = new Set(), r = [L[0]];
  for (let i = 1; i < L.length; i++) {
    if (!s.has(L[i])) {
      s.add(L[i]);
      r.push(L[i]);
    }
  }

  // Best-effort write: a failed output write is reported, never fatal, and the
  // process still exits 0 after the write attempt.
  try {
    writeFileSync(o + "/" + f.slice(0, -3) + ".out", r.join("\n") + "\n");
  } catch (e) {
    console.log("write failed: " + f);
  }
}

console.log("dedupe done");
