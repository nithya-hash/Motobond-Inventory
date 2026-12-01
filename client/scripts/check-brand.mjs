import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');

// Constructed dynamically so this check script contains no literal match.
const FORBIDDEN = ['soft', 'rate'].join('');
const FORBIDDEN_RE = new RegExp(FORBIDDEN, 'i');

const SKIP_DIRS = new Set(['node_modules', 'dist', '.git']);

function shouldSkipFile(name) {
  return name.startsWith('package-lock');
}

function walkRepo(dir, hits, stats) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;

    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(ROOT_DIR, fullPath).replace(/\\/g, '/');

    if (FORBIDDEN_RE.test(entry.name)) {
      hits.push(`${relPath} (filename match)`);
    }

    if (entry.isDirectory()) {
      walkRepo(fullPath, hits, stats);
    } else if (entry.isFile() && !shouldSkipFile(entry.name)) {
      stats.files += 1;
      const content = fs.readFileSync(fullPath, 'utf8');
      if (!FORBIDDEN_RE.test(content)) continue;

      const lines = content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (FORBIDDEN_RE.test(line)) {
          hits.push(`${relPath}:${idx + 1}`);
        }
      });
    }
  }
}

const hits = [];
const stats = { files: 0 };
walkRepo(ROOT_DIR, hits, stats);

console.log(`Brand check scanned ${stats.files} files across the repository.`);

if (hits.length > 0) {
  console.error(`FAIL: ${hits.length} match(es) found for the forbidden former name:`);
  hits.forEach((h) => console.error(`  - ${h}`));
  process.exit(1);
}

console.log('PASS: 0 matches for the former name across repository filenames and file contents.');
