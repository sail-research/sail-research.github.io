import { presentNews } from '../data/news-presentation';

type CmsConfig = { supabaseUrl: string; supabasePublishableKey: string; baseUrl: string };
type CmsWindow = Window & { SAIL_CMS_CONTENT_CONFIG?: CmsConfig };
type NewsRow = Parameters<typeof presentNews>[0];

const feeds = [...document.querySelectorAll<HTMLElement>('[data-news-feed]')];

function updateVisibility(feed: HTMLElement) {
  const button = feed.querySelector<HTMLButtonElement>('[data-news-toggle]');
  if (!button) return;
  const items = [...feed.querySelectorAll<HTMLElement>('[data-news-items] > li')];
  const count = Number(feed.dataset.newsInitialCount) || 5;
  const expanded = button.getAttribute('aria-expanded') === 'true';
  items.forEach((item, index) => { item.hidden = !expanded && index >= count; });
  button.hidden = items.length <= count;
  button.replaceChildren(document.createTextNode(expanded ? 'See less ' : 'See more '));
  const arrow = document.createElement('span');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = expanded ? '↑' : '↓';
  button.append(arrow);
}

feeds.forEach((feed) => {
  feed.querySelector<HTMLButtonElement>('[data-news-toggle]')?.addEventListener('click', (event) => {
    const button = event.currentTarget as HTMLButtonElement;
    button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
    updateVisibility(feed);
  });
  updateVisibility(feed);
});

function safeLink(value: string, baseUrl: string) {
  if (value.startsWith('/') && !value.startsWith('//')) return `${baseUrl}${value}`;
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.href : ''; }
  catch { return ''; }
}

function renderRows(feed: HTMLElement, rows: NewsRow[], baseUrl: string) {
  const list = feed.querySelector<HTMLElement>('[data-news-items]');
  if (!list) return;
  const limit = Number(feed.dataset.newsLimit) || rows.length;
  const fragment = document.createDocumentFragment();
  rows.slice(0, limit).map(presentNews).forEach((item) => {
    const li = document.createElement('li');
    li.className = 'academic-news-item';
    const date = document.createElement('span');
    date.className = 'academic-news-date';
    date.textContent = item.date;
    const content = document.createElement('span');
    content.className = 'academic-news-text';
    content.append(item.prefix);
    const href = safeLink(item.link, baseUrl);
    if (href) {
      const anchor = document.createElement('a');
      anchor.href = href;
      anchor.textContent = item.title;
      content.append(anchor);
    } else content.append(item.title);
    content.append(item.suffix);
    li.append(date, content);
    fragment.append(li);
  });
  list.replaceChildren(fragment);
  updateVisibility(feed);
}

const config = (window as CmsWindow).SAIL_CMS_CONTENT_CONFIG;
if (feeds.length && config) {
  const query = 'select=month_label,sort_date,label,title,summary,link_url&is_published=eq.true&order=sort_date.desc,sort_order.desc';
  fetch(`${config.supabaseUrl}/rest/v1/cms_news?${query}`, {
    headers: { apikey: config.supabasePublishableKey, Authorization: `Bearer ${config.supabasePublishableKey}` },
  })
    .then((response) => { if (!response.ok) throw new Error('Unable to load news'); return response.json(); })
    .then((rows: NewsRow[]) => { if (rows.length) feeds.forEach((feed) => renderRows(feed, rows, config.baseUrl)); })
    .catch(() => { /* Keep the local fallback when CMS is unavailable. */ });
}
