// Page behaviour: project cards, popup, year filter, entrance and navigation. Needs data.js.

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bodyHTML = p => `
  ${p.role ? `<p class="text-label-lg text-primary-subtle">${esc(p.role)}</p>` : ''}
  ${p.summary ? `<p class="text-body-md max-w-prose">${esc(p.summary)}</p>` : ''}
  ${p.points ? `<ul class="points sm:columns-2 gap-x-gutter-xl text-body-md text-on-surface-muted">${p.points.map(x =>
    `<li>${Array.isArray(x) ? `<b class="block text-on-surface font-semibold">${esc(x[0])}</b>${esc(x[1])}` : esc(x)}</li>`).join('')}</ul>` : ''}
  ${p.stack ? `<div class="flex flex-wrap gap-gutter-sm">${p.stack.map(s => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : ''}
  ${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener" class="self-start inline-flex items-center gap-gutter-xs text-label-lg text-primary-subtle hover:underline">Visit link<span class="material-symbols-outlined text-title-md" aria-hidden="true">arrow_outward</span></a>` : ''}`;

// Project details popup, shared by the featured buttons and the cards below
const dlg = document.getElementById('detail');
const openDetail = p => {
  dlg.innerHTML = `<div class="max-h-[85dvh] flex flex-col">
    <header class="flex items-start justify-between gap-gutter-md p-gutter-lg md:px-gutter-xl border-b border-outline-variant">
      <div><h3 id="detail-title" class="text-headline-md">${esc(p.title)}</h3><p class="text-body-md text-on-surface-muted">${esc(p.client)}<br>${esc(p.date)}</p>${platformsHTML(p)}</div>
      <button type="button" data-close aria-label="Close details" class="shrink-0 grid place-items-center w-11 h-11 rounded-full hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span class="material-symbols-outlined text-headline-md" aria-hidden="true">close</span></button>
    </header><div class="overflow-y-auto overscroll-contain [scrollbar-width:thin] p-gutter-lg md:px-gutter-xl flex flex-col gap-gutter-lg">${bodyHTML(p)}</div></div>`;
  const root = document.documentElement;
  root.style.setProperty('--sb', `${innerWidth - root.clientWidth}px`); // keep the scrollbar's space, so the page doesn't jump
  root.style.overflow = 'hidden';
  dlg.showModal();
};
document.querySelectorAll('[data-detail]').forEach(b => b.addEventListener('click', () => openDetail(featured[b.dataset.detail])));
dlg.addEventListener('close', () => { document.documentElement.style.overflow = ''; document.documentElement.style.removeProperty('--sb'); });
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });

// Smooth entrance: items fade up as they scroll into view (.r keeps them hidden until then)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const enter = (el, i = 0) => {
  el.classList.remove('r');
  if (!calm) el.animate([{ opacity: 0, transform: 'translateY(32px)' }, { opacity: 1, transform: 'none' }],
    { duration: 650, delay: i * 70, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' });
};
const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => { io.unobserve(e.target); enter(e.target, i); }),
  { rootMargin: '0px 0px -10% 0px' });

// More projects: pick the year a project ended; cards with details open the popup, cards with only a url are links
const yearOf = p => p.date.match(/\d{4}$/)[0];
const scrub = document.getElementById('year-scrub'), list = document.getElementById('more-projects');
const platformIcons = { // name, icon path, viewBox if not 24x24
  web: ['Web', '<path fill="none" stroke="currentColor" stroke-width="2" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM2 12h20M12 2c5.500 5.500 5.500 14.500 0 20M12 2c-5.500 5.500-5.500 14.500 0 20"/>'],
  android: ['Android', '<path d="M18.4395 5.5586c-.675 1.1664-1.352 2.3318-2.0274 3.498-.0366-.0155-.0742-.0286-.1113-.043-1.8249-.6957-3.484-.8-4.42-.787-1.8551.0185-3.3544.4643-4.2597.8203-.084-.1494-1.7526-3.021-2.0215-3.4864a1.1451 1.1451 0 0 0-.1406-.1914c-.3312-.364-.9054-.4859-1.379-.203-.475.282-.7136.9361-.3886 1.5019 1.9466 3.3696-.0966-.2158 1.9473 3.3593.0172.031-.4946.2642-1.3926 1.0177C2.8987 12.176.452 14.772 0 18.9902h24c-.119-1.1108-.3686-2.099-.7461-3.0683-.7438-1.9118-1.8435-3.2928-2.7402-4.1836a12.1048 12.1048 0 0 0-2.1309-1.6875c.6594-1.122 1.312-2.2559 1.9649-3.3848.2077-.3615.1886-.7956-.0079-1.1191a1.1001 1.1001 0 0 0-.8515-.5332c-.5225-.0536-.9392.3128-1.0488.5449zm-.0391 8.461c.3944.5926.324 1.3306-.1563 1.6503-.4799.3197-1.188.0985-1.582-.4941-.3944-.5927-.324-1.3307.1563-1.6504.4727-.315 1.1812-.1086 1.582.4941zM7.207 13.5273c.4803.3197.5506 1.0577.1563 1.6504-.394.5926-1.1038.8138-1.584.4941-.48-.3197-.5503-1.0577-.1563-1.6504.4008-.6021 1.1087-.8106 1.584-.4941z"/>'],
  ios: ['iOS', '<path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/>'],
  mendix: ['Mendix', '<path fill-rule="evenodd" d="M8.2 10.26h16a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4h-16a4 4 0 0 1-4-4v-16a4 4 0 0 1 4-4ZM12.796 19.5976C13.1493 18.8618 14.0536 18.2109 15.3959 18.2109C17.8262 18.2109 18.2642 20.2061 18.2642 21.0409V26.0181L20.6387 22.3002L18.3073 18.3807H21.0343L22.193 20.8004L23.3516 18.3807H26.0786L23.7472 22.3002L26.3047 26.3047H23.5494L22.193 23.8001L20.8365 26.3047L15.9187 26.3047V21.9324C15.9187 20.6872 15.4948 20.291 14.7601 20.291C13.771 20.291 13.333 21.1258 13.333 22.3569V26.3047H11.0016V21.9324C11.0016 20.6872 10.5777 20.291 9.84293 20.291C8.85387 20.291 8.41584 21.14 8.41584 22.3569V26.3047H6.07031V18.3807H7.93544L8.0626 19.4278H8.105C8.64192 18.5788 9.40493 18.2109 10.3799 18.2109C11.5809 18.2109 12.3863 18.8335 12.7536 19.5976H12.796Z"/>', '4.2 10.26 24 24'],
  sap: ['SAP', '<path d="M0 6.064v11.872h12.13L24 6.064zm3.264 2.208h.005c.863.001 1.915.245 2.676.633l-.82 1.43c-.835-.404-1.255-.442-1.73-.467-.708-.038-1.064.215-1.069.488-.007.332.669.633 1.305.838.964.306 2.19.715 2.377 1.9L7.77 8.437h2.046l2.064 5.576-.007-5.575h2.37c2.257 0 3.318.764 3.318 2.519 0 1.575-1.09 2.514-2.936 2.514h-.763l-.01 2.094-3.588-.003-.25-.908c-.37.122-.787.189-1.23.189-.456 0-.885-.071-1.263-.2l-.358.919-2 .006.09-.462c-.029.025-.057.05-.087.074-.535.43-1.208.629-2.037.644l-.213.002a5.075 5.075 0 0 1-2.581-.675l.73-1.448c.79.467 1.286.572 1.956.558.347-.007.598-.07.761-.239a.557.557 0 0 0 .156-.369c.007-.376-.53-.553-1.185-.756-.531-.164-1.135-.389-1.606-.735-.559-.41-.825-.924-.812-1.65a1.99 1.99 0 0 1 .566-1.377c.519-.537 1.357-.863 2.363-.863zm10.597 1.67v1.904h.521c.694 0 1.247-.23 1.248-.964 0-.709-.554-.94-1.248-.94zm-5.087.767l-.748 2.362c.223.085.481.133.757.133.268 0 .52-.047.742-.126l-.736-2.37z"/>', '0 4.3 24 15.4'], // wide logo: own viewBox
};
const platformsHTML = p => p.platforms ? `<span class="platforms" role="img" aria-label="Works with: ${p.platforms.map(k => platformIcons[k][0]).join(', ')}">${p.platforms.map(k => `<svg viewBox="${platformIcons[k][2] || '0 0 24 24'}"><title>${platformIcons[k][0]}</title>${platformIcons[k][1]}</svg>`).join('')}</span>` : '';
const logoHTML = p => p.logo ? `<img src="${esc(p.logo)}" alt="" class="client-logo">` : '';
document.querySelectorAll('#projects [data-detail]').forEach(b => { // the featured cards get the same icons and logo
  const p = featured[b.dataset.detail], card = b.closest('article');
  card.querySelector('header').insertAdjacentHTML('beforeend', platformsHTML(p)); card.insertAdjacentHTML('beforeend', logoHTML(p));
});
const cardHTML = p => {
  const more = p.summary || p.points, tag = more ? 'button' : p.url ? 'a' : 'article', live = tag !== 'article';
  const i = projects.indexOf(p);
  const attrs = more ? `type="button" data-i="${i}" aria-haspopup="dialog"` : p.url ? `href="${esc(p.url)}" target="_blank" rel="noopener"` : '';
  return `<${tag} ${attrs} class="tilt group relative overflow-hidden h-full text-left bg-surface-card border border-outline-variant rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
    <div class="w-full flex items-start justify-between">
      <span class="font-display text-[44px] leading-none font-extrabold text-outline-variant group-hover:text-primary transition-colors" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      ${live ? `<span class="material-symbols-outlined text-title-lg text-on-surface-muted group-hover:text-primary group-hover:rotate-90 transition-transform duration-card-hover" aria-hidden="true">${more ? 'add' : 'arrow_outward'}</span>` : ''}
    </div>
    <div class="flex flex-col gap-gutter-xs">
      <h3 class="font-title text-title-lg group-hover:text-primary transition-colors">${esc(p.title)}</h3>
      <p class="font-body text-body-md text-on-surface-muted">${esc(p.client)}</p>
      ${platformsHTML(p)}
    </div>
    <span class="chip mt-auto self-start">${esc(p.date)}</span>
    ${logoHTML(p)}
  </${tag}>`;
};
const inYear = y => projects.filter(p => y === 'All' || yearOf(p) === y);
const showYear = y => {
  list.innerHTML = inYear(y).map(cardHTML).join('');
  scrub.querySelectorAll('button').forEach(b => { const on = b.dataset.y === y; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
};
scrub.innerHTML = ['All', ...[...new Set(projects.map(yearOf))].sort().reverse()].map(y => {
  const n = inYear(y).length;
  return `<button type="button" data-y="${y}" class="ys"><span>${y}</span><small>${n} project${n > 1 ? 's' : ''}</small></button>`;
}).join('');
scrub.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { showYear(b.dataset.y); scrub.scrollTo({ left: b.offsetLeft - (scrub.clientWidth - b.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); [...list.children].forEach((c, i) => enter(c, i)); } });
list.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) openDetail(projects[b.dataset.i]); });
if (!calm && matchMedia('(hover: hover)').matches) { // spotlight follows the cursor and the card tilts toward it
  list.addEventListener('pointermove', e => {
    const c = e.target.closest('.tilt'); if (!c) return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    c.style.setProperty('--mx', `${x * 100}%`); c.style.setProperty('--my', `${y * 100}%`);
    c.style.transform = `perspective(900px) rotateX(${(.5 - y) * 8}deg) rotateY(${(x - .5) * 10}deg) translateY(-4px)`;
  });
  list.addEventListener('pointerout', e => { const c = e.target.closest('.tilt'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
}
showYear('All');

document.querySelectorAll('#about > div > :first-child, #about > div > :last-child > *, section:not(#about) > div > :first-child:has(h2), #projects article, #year-scrub, #more-projects > *, #experience ol > li, #education > h3, #education a, #contact > div')
  .forEach(el => { el.classList.add('r'); io.observe(el); });
document.getElementById('year').textContent = new Date().getFullYear();
const workStart = new Date(2019, 9, 1); // October 2019 (months count from 0)
document.getElementById('years').textContent = Math.floor((new Date() - workStart) / (365.25 * 864e5));

// Nav scroll-spy: the pill slides to the section you're reading
(() => {
  const nav = document.getElementById('nav'), ind = document.getElementById('nav-ind');
  const links = [...nav.querySelectorAll('a')];
  const secs = links.map(a => document.querySelector(a.getAttribute('href')));
  let current = null, raf = 0, tops = [], end = 0;
  const measure = () => { // positions are cached, so scrolling never forces a layout
    tops = secs.map(s => s.getBoundingClientRect().top + scrollY); end = document.documentElement.scrollHeight - innerHeight - 4;
  };
  const show = a => {
    links.forEach(l => l.classList.toggle('active', l === a));
    if (!a) { ind.style.opacity = '0'; return; }
    ind.style.left = `${a.offsetLeft}px`; ind.style.width = `${a.offsetWidth}px`; ind.style.opacity = '1';
  };
  const spy = () => {
    raf = 0;
    const y = scrollY, line = y + innerHeight * .35;
    let i = tops.findLastIndex(t => t <= line);
    if (y >= end) i = secs.length - 1;
    const a = links[i] || null;
    if (a !== current) { current = a; show(a); }
  };
  addEventListener('scroll', () => { raf ||= requestAnimationFrame(spy); }, { passive: true });
  addEventListener('resize', () => show(current));
  document.fonts.ready.then(() => show(current));
  new ResizeObserver(() => { measure(); spy(); }).observe(document.body);
})();
