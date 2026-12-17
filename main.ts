import { readdirSync, statSync, mkdirSync, openSync, readSync, writeSync, closeSync } from "node:fs";

// Dedupe each input stream: read in fixed chunks (no whole-file load), keep the first line as the
// header and emit it unconditionally, drop any later line whose exact text was already emitted,
// and terminate every emitted line with a single "\n".
const IN = process.env.MAKEFUN_INPUT_DIR || "/input";
const OUT = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const CHUNK = 1 << 22;

function dedupe(name) {
  const path = IN + "/" + name;
  if (!statSync(path).isFile()) return;
  const fd = openSync(path, "r");
  const wfd = openSync(OUT + "/" + name.slice(0, -3) + ".out", "w");
  const buf = Buffer.allocUnsafe(CHUNK);
  const out = Buffer.allocUnsafe(1 << 20);
  const seen = new Set();
  let olen = 0, carry = null, header = true;

  const emit = (line) => {
    const bytes = Buffer.byteLength(line) + 1;
    if (olen + bytes > out.length) {
      writeSync(wfd, out, 0, olen);
      olen = 0;
    }
    if (bytes > out.length) {
      writeSync(wfd, Buffer.from(line + "\n"));
      return;
    }
    olen += out.write(line, olen);
    out[olen++] = 10;
  };
  const take = (line) => {
    if (header) {
      header = false;
      emit(line);
    } else if (!seen.has(line)) {
      seen.add(line);
      emit(line);
    }
  };

  let n;
  while ((n = readSync(fd, buf, 0, CHUNK, null)) > 0) {
    const view = buf.subarray(0, n);
    let start = 0, i;
    while ((i = view.indexOf(10, start)) !== -1) {
      if (carry) {
        take(Buffer.concat([carry, view.subarray(start, i)]).toString());
        carry = null;
      } else {
        take(view.toString("utf8", start, i));
      }
      start = i + 1;
    }
    if (start < n) carry = Buffer.from(view.subarray(start, n));
  }
  if (carry) take(carry.toString());
  writeSync(wfd, out, 0, olen);
  closeSync(fd);
  closeSync(wfd);
}

try {
  mkdirSync(OUT, { recursive: true });
} catch {}

try {
  for (const name of readdirSync(IN)) {
    if (!name.endsWith(".in")) continue;
    try {
      dedupe(name);
    } catch {}
  }
} catch {}
