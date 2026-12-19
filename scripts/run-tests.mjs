import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tests = readdirSync(path.join(root, 'tests')).filter(name => /\.test\.tsx?$/.test(name)).sort().map(name => `tests/${name}`);
const result = spawnSync(process.execPath, ['--import', 'tsx', '--test', ...tests], {
  cwd: root, stdio: 'inherit', env: { ...process.env, TSX_TSCONFIG_PATH: path.join(root, 'tsconfig.app.json') },
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
