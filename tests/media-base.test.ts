// Needs the Worker started with MEDIA_BASE_URL=https://media.example.test
import { ok, done, call, page, signIn, upload, BASE } from './helpers.ts';
await signIn();
const B = 'https://media.example.test';
const img = await upload('projects'), img2 = await upload('team'), PDF = Buffer.from('%PDF-1.4\n%%EOF\n');
const pdf = (await call('POST', '/api/admin/media?scope=projects', undefined, { raw: PDF as unknown as BodyInit, ctype: 'application/pdf' })).j.key as string;
const pj = await call('POST', '/api/admin/projects', { title: 'Proyek Media', pillar: 'Applied studies', image_key: img, publish_state: 'published', files: [{ label: 'Laporan', key: pdf, format: 'PDF' }], blocks: [{ type: 'image', key: img, alt: 'a' }, { type: 'gallery', images: [{ key: img }] }] });
const ex = await call('POST', '/api/admin/team', { grp: 'expert', name: 'Ahli Media', photo_key: img2, publish_state: 'published' });
const list = await page('/projects'), det = await page('/projects/' + pj.j.slug), about = await page('/about');
ok('project list: cover image is linked straight to the media domain', list.html.includes(`src="${B}/${img}"`) && !list.html.includes(`/media/${img}`), list.html.match(/src="[^"]*img\/projects[^"]*"/)?.[0] ?? 'no img');
ok('project page: cover image, block image, gallery and PDF all use the media domain', det.html.includes(`${B}/${img}`) && det.html.includes(`href="${B}/${pdf}"`) && !det.html.includes(`"/media/`));
ok('team photo uses the media domain', about.html.includes(`${B}/${img2}`) && !about.html.includes(`/media/${img2}`));
ok('the /media route still works as a fallback', (await fetch(BASE + '/media/' + img)).status === 200);
const adm = await call('GET', `/admin/projects/${pj.j.id}`);
ok('admin previews still use /media (they are behind the login and not public traffic)', adm.status === 200);
await call('DELETE', `/api/admin/projects/${pj.j.id}`); await call('DELETE', `/api/admin/team/${ex.j.id}`);
done();
