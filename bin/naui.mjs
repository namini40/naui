#!/usr/bin/env node
import { cp, mkdir, access } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(packageRoot, 'skills', 'ui-design-workbench');
const [command, ...args] = process.argv.slice(2);
const help = `naui — UI design workbench and AI skill

Usage:
  naui init [project-directory]           Create an offline starter workbench
  naui install-skill [project-directory]  Install the skill in .agents/skills
  naui --help                            Show this help

Run in the project directory when no directory is supplied.`;

async function main() {
  if (!command || command === '--help' || command === '-h') {
    console.log(help);
    return;
  }
  if (!['init', 'install-skill'].includes(command) || args.length > 1 || args[0]?.startsWith('-')) {
    throw new Error(`Unknown command or arguments.\n\n${help}`);
  }
  const root = resolve(args[0] ?? '.');
  await access(root);
  if (command === 'init') {
    const result = spawnSync(process.execPath, [join(skill, 'scripts', 'init.mjs'), root], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exitCode = result.status ?? 1;
    return;
  }
  const directory = join(root, '.agents', 'skills');
  const target = join(directory, 'ui-design-workbench');
  try {
    await access(target);
    throw new Error(`Skill already exists at ${target}. Inspect it before replacing it.`);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await mkdir(directory, { recursive: true });
  await cp(skill, target, { recursive: true, errorOnExist: true, force: false });
  console.log(`Installed skill at ${target}`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
