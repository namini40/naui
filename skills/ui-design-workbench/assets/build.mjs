import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import './model.js';
const here = new URL('./', import.meta.url);
const read = name => readFile(new URL(name, here), 'utf8');
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--check-revision')) throw new Error('Usage: node build.mjs [--check-revision file.json]');
const model = JSON.parse(await read('design.json'));
model.revision = createHash('sha256').update(JSON.stringify(model)).digest('hex').slice(0,20);
UIDesign.index(model);
if (args.length) {
  const draft = UIDesign.readRevision(model, JSON.parse(await readFile(args[1], 'utf8')));
  const changes = UIDesign.changes(model, draft);
  console.log(JSON.stringify({changes, affected: UIDesign.affectedItems(model, changes).map(item => item.id)}, null, 2));
} else {
  const [template, style, shared, app] = await Promise.all(['template.html','style.css','model.js','app.js'].map(read));
  const parts = {STYLE: style, DESIGN: JSON.stringify(model).replaceAll('<','\\u003c'), MODEL: shared, APP: app};
  await writeFile(new URL('../workbench.html', here), template.replace(/<!-- (STYLE|DESIGN|MODEL|APP) -->/g, (_, key) => parts[key]));
  console.log(`Built .ui/workbench.html (${model.revision})`);
}
