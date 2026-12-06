import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const ssrEntryPath = path.join(rootDir, 'dist-ssr', 'entry-server.js');

const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
const { ALL_ROUTES, renderRoute } = await import(pathToFileURL(ssrEntryPath).href);

const HEAD_BLOCK_REGEX = /<!--seo-head-start-->[\s\S]*?<!--seo-head-end-->/;

for (const route of ALL_ROUTES) {
  const { html, head } = renderRoute(route);

  let pageHtml = template.replace(
    HEAD_BLOCK_REGEX,
    `<!--seo-head-start-->\n    ${head}\n    <!--seo-head-end-->`
  );
  pageHtml = pageHtml.replace('<!--ssr-outlet-->', html);

  if (route === '/') {
    fs.writeFileSync(path.join(distDir, 'index.html'), pageHtml, 'utf-8');
  } else {
    const cleanSlug = route.replace(/^\//, '');
    const routeDir = path.join(distDir, cleanSlug);
    fs.mkdirSync(routeDir, { recursive: true });
    fs.writeFileSync(path.join(routeDir, 'index.html'), pageHtml, 'utf-8');
  }

  console.log(`[prerender] Generated static HTML for ${route}`);
}

fs.rmSync(path.join(rootDir, 'dist-ssr'), { recursive: true, force: true });
