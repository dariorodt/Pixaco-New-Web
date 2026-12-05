import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import { AppRoute } from './types';
import { ALL_ROUTES, renderHeadTagsHtml } from './seo/seoConfig';

export { ALL_ROUTES };

export function renderRoute(route: AppRoute): { html: string; head: string } {
  const html = renderToString(
    <StrictMode>
      <App initialRoute={route} />
    </StrictMode>
  );
  const head = renderHeadTagsHtml(route);
  return { html, head };
}
