// The site moved to daichunghy.github.io. This turns every staged HTML page on
// the old address into a redirect to the same path on the new one. Other files
// (PDFs, images) stay, so direct links to them keep working.
import fs from 'node:fs/promises';
import path from 'node:path';

const OUT_DIR = path.join(process.cwd(), '.deploy', 'public');
const NEW_ORIGIN = 'https://daichunghy.github.io';
const OLD_ORIGIN = 'https://daichunghy-ben.github.io';
const KEEP_META = /<meta\b[^>]*(?:property=["']og:|name=["'](?:twitter:|description|google-site-verification))[^>]*>/gi;

const stub = ({ lang, title, meta, target, script }) => `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>${script}</script>
<noscript><meta http-equiv="refresh" content="0; url=${target}"></noscript>
<title>${title}</title>
<link rel="canonical" href="${target}">
${meta.join('\n')}
</head>
<body><p>This page has moved to <a href="${target}">${target}</a>.</p></body>
</html>
`;

const entries = await fs.readdir(OUT_DIR, { recursive: true });
let count = 0;
for (const rel of entries.filter((name) => name.endsWith('.html') && name !== '404.html')) {
  const file = path.join(OUT_DIR, rel);
  const html = await fs.readFile(file, 'utf8');
  const target = `${NEW_ORIGIN}/${rel.split(path.sep).join('/')}`;
  await fs.writeFile(file, stub({
    lang: html.match(/<html[^>]*\blang=["']([^"']+)/i)?.[1] ?? 'en',
    title: html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? 'Page moved',
    meta: (html.match(KEEP_META) ?? []).map((tag) => tag.replaceAll(OLD_ORIGIN, NEW_ORIGIN)),
    target,
    script: `location.replace(${JSON.stringify(target)} + location.search + location.hash);`,
  }));
  count += 1;
}

// Paths with no page of their own, including the bare root.
await fs.writeFile(path.join(OUT_DIR, '404.html'), stub({
  lang: 'en',
  title: 'Page moved',
  meta: [],
  target: `${NEW_ORIGIN}/portfolio/`,
  script: `location.replace(${JSON.stringify(NEW_ORIGIN)} + (location.pathname === '/' ? '/portfolio/' : location.pathname) + location.search + location.hash);`,
}).replace(/<noscript>.*<\/noscript>\n/, ''));

console.log(`Redirected ${count} pages to ${NEW_ORIGIN}.`);
