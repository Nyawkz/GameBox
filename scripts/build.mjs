import { cp, mkdir, rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const path of ['index.html', 'manifest.json', 'sw.js', 'src', 'assets']) {
  await cp(path, `dist/${path}`, { recursive: true });
}
for (const path of ['LICENSE', 'TERMS_OF_SERVICE.md', 'PRIVACY_POLICY.md', 'PERSONAL_DATA_CONSENT.md', 'CONTENT_POLICY.md', 'COPYRIGHT_POLICY.md', 'DISCLAIMER.md']) {
  await cp(path, `dist/${path}`);
}
console.log('GameBox static site built in dist/.');
