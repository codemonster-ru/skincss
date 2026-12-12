import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../packages/@codemonster-ru-vite/package.json', import.meta.url));
const consumer = await mkdtemp(join(tmpdir(), 'skincss-packed-'));
const npm = (args, cwd) => execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
  cwd,
  encoding: 'utf8',
});
const run = (args) => execFileSync(process.execPath, args, { cwd: consumer, stdio: 'inherit' });

try {
  const packages = JSON.parse(npm(['pack', '--workspaces', '--ignore-scripts', '--json', '--pack-destination', consumer], new URL('..', import.meta.url)));
  const archives = packages.map(({ filename }) => join(consumer, filename));
  await writeFile(join(consumer, 'package.json'), '{"private":true}\n');
  npm(['install', '--offline', '--ignore-scripts', '--no-audit', '--package-lock=false', ...archives], consumer);
  // Reuse the locked Vite and Node types from the workspace install.
  const modules = join(consumer, 'node_modules');
  await mkdir(join(modules, '@types'), { recursive: true });
  for (const name of ['vite', '@types/node']) {
    await symlink(dirname(require.resolve(`${name}/package.json`)), join(modules, name), 'junction');
  }

  const behavior = `assert.equal(typeof compiler.bootstrap, 'function');
assert.equal(typeof compiler.refresh, 'function');
assert.equal(compiler.setBase(process.cwd()), process.cwd());
assert.equal(skincss()[0].name, '@codemonster-ru/vite-plugin-skincss:scan');`;
  const css = '@codemonster-ru/skincss/dist/index.css';
  const esm = `import assert from 'node:assert/strict';
import * as compiler from '@codemonster-ru/skincss';
import skincss from '@codemonster-ru/vite-plugin-skincss';
assert.ok(import.meta.resolve('${css}').endsWith('/dist/index.css'));
${behavior}`;
  const cjs = `const assert = require('node:assert/strict');
const compiler = require('@codemonster-ru/skincss');
const { default: skincss } = require('@codemonster-ru/vite-plugin-skincss');
assert.ok(require.resolve('${css}').endsWith('index.css'));
${behavior}`;
  const api = "const base: string = compiler.setBase('.'); const name: string = plugin.default()[0].name;";
  const esmTypes = "import * as compiler from '@codemonster-ru/skincss'; " +
    "import * as plugin from '@codemonster-ru/vite-plugin-skincss'; " + api;
  const cjsTypes = "import compiler = require('@codemonster-ru/skincss'); " +
    "import plugin = require('@codemonster-ru/vite-plugin-skincss'); " + api;

  await writeFile(join(consumer, 'consumer.mjs'), esm);
  await writeFile(join(consumer, 'consumer.cjs'), cjs);
  await writeFile(join(consumer, 'consumer.mts'), esmTypes);
  await writeFile(join(consumer, 'consumer.cts'), cjsTypes);
  run(['consumer.mjs']);
  run(['consumer.cjs']);
  run([require.resolve('typescript/bin/tsc'), '--noEmit', '--strict', '--module', 'node16', 'consumer.mts', 'consumer.cts']);
} finally {
  await rm(consumer, { recursive: true, force: true });
}
