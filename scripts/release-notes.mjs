// CHANGELOG.md'den bir sürümün notlarını yazdırır (release.yml kullanır).
import { readFileSync } from 'node:fs';
const v = process.argv[2];
const log = readFileSync('CHANGELOG.md', 'utf8');
const re = new RegExp(`## \\[${v.replace(/\./g, '\\.')}\\][^\\n]*\\n([\\s\\S]*?)(?=\\n## \\[|$)`);
const m = log.match(re);
process.stdout.write((m ? m[1].trim() : `v${v}`) + '\n');
