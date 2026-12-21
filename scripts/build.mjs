import { cp, mkdir, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const path of ['index.html', 'manifest.json', 'sw.js', 'src', 'assets']) {
  await cp(path, `dist/${path}`, { recursive: true });
}
console.log('GameBox static site built in dist/.');
