import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { loadSshWorkbenchBundle } from '../packages/git-server/dist/sshWorkbenchBundle.js';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
if (git('status', '--porcelain')) throw Error('需要干净的发行提交');
const manifest = JSON.parse(await readFile('apps/plugin/.codex-plugin/plugin.json', 'utf8'));
if (manifest.version !== JSON.parse(await readFile('apps/plugin/package.json', 'utf8')).version) throw Error('插件版本不一致');
const files = {};
for (const name of ['index.html', 'plugin.js', 'plugin.css']) files[name] = await readFile('apps/plugin/dist/' + name, 'utf8');
// 与 SSH 工作台共用生产依赖闭包，不包含开发依赖或宿主凭据。
const runtime = { api: 1, ...await loadSshWorkbenchBundle() };
const entries = JSON.parse(gunzipSync(Buffer.from(runtime.contents, 'base64'), { maxOutputLength: 48 * 1024 * 1024 }));
if (!entries.some(([name]) => name === 'node_modules/@astragit/git-server/dist/pluginWorker.js')) throw Error('缺少 Git 后端入口');
const bundle = JSON.stringify({ sourceCommit: git('rev-parse', 'HEAD'), manifest, files, runtime });
if (Buffer.byteLength(bundle) > 16 * 1024 * 1024) throw Error('工作台插件超出容量限制');
await mkdir('release', { recursive: true });
await writeFile('release/workbench-plugin.json', bundle);
