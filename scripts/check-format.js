import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
  .split('\n')
  .filter((file) => file && !file.endsWith('.gitkeep'));

const offenders = files.filter((file) => /[ \t]$/m.test(readFileSync(file, 'utf8')));

if (offenders.length > 0) {
  console.error(`Trailing whitespace found in:\n${offenders.join('\n')}`);
  process.exit(1);
}
