import { cp, mkdir, writeFile, access } from 'node:fs/promises';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2);
if (args.length !== 1) throw new Error('Usage: node init.mjs <project-root>');
const root = resolve(args[0]);
const ui = join(root, '.ui');
const dest = join(ui, 'workbench');
const exists = async p => access(p).then(() => true, () => false);
for (const path of [dest, join(ui, 'workbench.html'), join(ui, 'navigation.html')]) {
  if (await exists(path)) throw new Error(`Workbench output already exists at ${path}. Inspect it before changing it.`);
}
await access(root);
await mkdir(ui, { recursive: true });
await cp(resolve(dirname(fileURLToPath(import.meta.url)), '../assets'), dest, { recursive: true, errorOnExist: true, force: false });
if (!await exists(join(ui, '.gitignore'))) await writeFile(join(ui, '.gitignore'), '*\n', { flag: 'wx' });
const { spawnSync } = await import('node:child_process');
const build = spawnSync(process.execPath, [join(dest, 'build.mjs')], { cwd: root, stdio: 'inherit' });
if (build.status !== 0) process.exit(build.status || 1);
