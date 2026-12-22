const index = document.querySelector<HTMLElement>('.publication-index');
if (index) {
  const results = index.querySelector<HTMLElement>('[data-cms-publications]')!;
  const nav = index.querySelector<HTMLElement>('[data-year-navigation]')!;
  let current = 'all';
  const update = () => {
    const groups = [...results.querySelectorAll<HTMLElement>('[data-publication-year]')];
    const years = groups.map((group) => group.dataset.publicationYear!).filter(Boolean);
    if (!years.includes(current)) current = 'all';
    nav.replaceChildren();
    for (const year of ['all', ...years]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = year === 'all' ? 'All Years' : `${year} (${groups.find((group) => group.dataset.publicationYear === year)?.querySelectorAll('.academic-publication-item').length || 0})`;
      button.setAttribute('aria-pressed', String(current === year));
      button.addEventListener('click', () => { current = year; update(); nav.querySelector<HTMLButtonElement>(`button[aria-pressed="true"]`)?.focus(); });
      nav.append(button);
    }
    groups.forEach((group) => { group.hidden = current !== 'all' && group.dataset.publicationYear !== current; });
    nav.hidden = years.length === 0;
  };
  document.addEventListener('sail:publications-updated', update);
  const dialog = document.querySelector<HTMLDialogElement>('[data-figure-dialog]');
  const fullImage = dialog?.querySelector<HTMLImageElement>('[data-figure-full]');
  const caption = dialog?.querySelector<HTMLElement>('[data-figure-caption]');
  index.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>('[data-figure-zoom]');
    const thumbnail = button?.querySelector<HTMLImageElement>('img');
    if (!button || !thumbnail || !dialog || !fullImage || !caption) return;
    fullImage.src = thumbnail.currentSrc || thumbnail.src;
    fullImage.alt = thumbnail.alt;
    caption.textContent = thumbnail.alt;
    dialog.showModal();
  });
  dialog?.querySelector('[data-figure-close]')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  index.addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement)) return;
    const figure = image.closest('.academic-publication-figure');
    if (!figure) return;
    const placeholder = document.createElement('div');
    placeholder.className = 'academic-publication-figure publication-placeholder';
    const label = document.createElement('span'); label.textContent = 'SAIL RESEARCH';
    const description = document.createElement('strong'); description.textContent = 'Figure coming soon';
    placeholder.append(label, description);
    figure.replaceWith(placeholder);
  }, true);
  index.dataset.enhanced = 'true';
  update();
}
