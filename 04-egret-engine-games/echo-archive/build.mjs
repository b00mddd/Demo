// SPDX-License-Identifier: Apache-2.0
import { copyFile, cp, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const project = new URL('./', import.meta.url);
const output = new URL('./dist/', project);

const { outputFiles } = await build({
  absWorkingDir: fileURLToPath(project),
  entryPoints: ['main.mjs'],
  bundle: true,
  format: 'esm',
  minify: true,
  legalComments: 'eof',
  outfile: 'dist/game.js',
  write: false
});

await mkdir(output, { recursive: true });
await cp(new URL('./assets/', project), new URL('./assets/', output), { recursive: true });

for (const file of ['index.html', 'LICENSE', 'NOTICE']) {
  await copyFile(new URL(file, project), new URL(file, output));
}

await writeFile(new URL('game.js', output), outputFiles[0].contents);
console.log('白鹭发布文件已生成到 dist 文件夹。');
