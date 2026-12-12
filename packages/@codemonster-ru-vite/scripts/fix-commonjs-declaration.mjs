import { readFile, writeFile } from 'node:fs/promises';

const path = new URL('../dist/index.d.cts', import.meta.url);
const declaration = await readFile(path, 'utf8');
const viteImport = "import { Plugin } from 'vite';";
if (!declaration.includes(viteImport)) {
    throw new Error('Expected the Vite Plugin import in the CommonJS declaration');
}

// tsup emits the same Vite import for both formats. Vite supplies ESM types.
await writeFile(path, declaration.replace(
    viteImport,
    "import type { Plugin } from 'vite' with { 'resolution-mode': 'import' };",
));
