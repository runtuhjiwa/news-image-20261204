// news-image-20261204 entry (Node 22, standard library only).
//
// The entry is the image beside this file. The program checks it over —
// PNG signature, pixel size and file size against the gate's caps — and
// then copies it to the output directory as entry.png, deterministically:
// the same input bytes always produce the same output bytes.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, 'entry.png');
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outDir, 'entry.png');

const bytes = statSync(source).size;
const head = readFileSync(source).subarray(0, 33);

// PNG signature: 89 50 4E 47 0D 0A 1A 0A, then IHDR with width/height.
const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
if (!signature.every((v, i) => head[i] === v)) {
  throw new Error('entry.png is not a PNG file');
}
if (head.subarray(12, 16).toString('latin1') !== 'IHDR') {
  throw new Error('entry.png has no IHDR chunk');
}
const width = head.readUInt32BE(16);
const height = head.readUInt32BE(20);

const problems: string[] = [];
if (bytes > 1048576) problems.push(`entry.png is ${bytes} bytes (max 1048576)`);
if (width > 1024 || height > 1024) problems.push(`entry.png is ${width}x${height} pixels (max 1024x1024)`);
if (problems.length > 0) {
  for (const line of problems) console.error(line);
  throw new Error('entry.png is past the gate limits');
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

// The grader runs the program twice and both runs must write the same
// bytes, so read the copy back and confirm it matches the source exactly.
const copied = readFileSync(target);
if (copied.length !== bytes || !copied.equals(readFileSync(source))) {
  throw new Error('copied entry.png does not match the source');
}
console.log(`copied entry.png (${bytes} bytes, ${width}x${height}) to ${target}`);
