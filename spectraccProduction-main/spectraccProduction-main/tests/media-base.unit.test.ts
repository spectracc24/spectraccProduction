// Run: node --experimental-strip-types --no-warnings tests/media-base.unit.test.ts
import { mediaUrl, normalizeMediaUrl } from '../lib/format.ts';
let pass = 0, fail = 0;
const ok = (name: string, cond: boolean) => { cond ? pass++ : fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name); };
ok('direct HTTPS image URL remains unchanged', mediaUrl('https://images.example.org/photo.jpg') === 'https://images.example.org/photo.jpg');
const drive = 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUv/view?usp=sharing';
ok('Google Drive share link normalizes to thumbnail URL', mediaUrl(drive) === 'https://drive.google.com/thumbnail?id=1AbCdEfGhIjKlMnOpQrStUv&sz=w1600');
ok('Google Drive open?id link also normalizes', mediaUrl('https://drive.google.com/open?id=1AbCdEfGhIjKlMnOpQrStUv') === 'https://drive.google.com/thumbnail?id=1AbCdEfGhIjKlMnOpQrStUv&sz=w1600');
for (const bad of ['javascript:alert(1)', 'data:image/png,x', '//evil.example', 'not-a-url', 'img/team/legacy-key.jpg', null, '']) ok(`invalid or legacy media is not served: ${bad}`, normalizeMediaUrl(bad as string | null) === null);
console.log(`\n${pass} passed, ${fail} failed`); if (fail) process.exitCode = 1;
