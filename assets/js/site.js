(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const topBar = $('#header');
  const menu = $('#menu');
  const menuButton = $('#nav-button');
  const mobile = matchMedia('(max-width:760px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const getTarget = a => document.getElementById(a.getAttribute('href').slice(1));

  function setMenu(show, restore = false) {
    menu.classList.toggle('open', show);
    menuButton.setAttribute('aria-expanded', String(show));
    menuButton.setAttribute('aria-label', show ? 'Zamknij menu' : 'Otwórz menu');
    if (show) $('a', menu)?.focus({ preventScroll: true });
    else if (restore) menuButton.focus({ preventScroll: true });
  }
  menuButton.hidden = !menu.children.length;
  menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  mobile.addEventListener('change', () => setMenu(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false, true);
  });
  document.addEventListener('focusin', e => {
    if (!topBar.contains(e.target)) setMenu(false);
  });

  // Details remain native and usable even with all scripts disabled.
  const rows = all('.service');
  const toggle = $('.toggle-all');
  function updateToggle() {
    if (!toggle) return;
    const expanded = rows.every(row => row.open);
    toggle.toggleAttribute('data-all', expanded);
    $('span', toggle).textContent = expanded ? 'Zwiń wszystkie' : 'Rozwiń wszystkie';
  }
  if (toggle && rows.length) {
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const open = !rows.every(row => row.open);
      rows.forEach(row => row.open = open);
      updateToggle();
    });
    rows.forEach(row => row.addEventListener('toggle', () => {
      updateToggle();
      requestUpdate();
    }));
    updateToggle();
  }
  function expose(target) {
    if (!target) return;
    if (target.matches('details')) target.open = true;
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!menuButton.contains(event.target)) setMenu(false);
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const target = getTarget(link);
    expose(target);
    if (target?.matches('details')) $('summary', target)?.focus({preventScroll:true});
  });
  function arrive() {
    const target = document.getElementById(location.hash.slice(1));
    expose(target);
    if (target?.matches('details')) target.scrollIntoView({block:'start',behavior:'instant'});
  }
  window.addEventListener('hashchange', arrive);
  if (location.hash) arrive();

  const nav = all('.nav-link,.contact-link').map(a => [a,getTarget(a)]);
  const hero = $('#start');
  let scheduled = false;
  function paint() {
    scheduled = false;
    const maxY = document.documentElement.scrollHeight - innerHeight;
    const progress = Math.max(0, Math.min(1, scrollY / Math.max(maxY,1)));
    topBar.style.setProperty('--read',progress);
    const line = topBar.offsetHeight + innerHeight * .24;
    let active;
    for (const [link,section] of nav) {
      if (section.getBoundingClientRect().top <= line || progress >= .999) active = link;
    }
    for (const [link] of nav) {
      if (link === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    // A cross-section of the layers opens as the reader moves down the page.
    const bottom = hero.getBoundingClientRect().bottom;
    const space = hero.offsetHeight;
    const fraction = Math.max(0, Math.min(1, (space - bottom + topBar.offsetHeight) / space));
    hero.style.setProperty('--spread', reduced.matches ? 0 : fraction.toFixed(3));
  }
  function requestUpdate() {
    if (!scheduled) requestAnimationFrame(paint);
    scheduled = true;
  }
  window.addEventListener('scroll', requestUpdate, { passive:true });
  window.addEventListener('resize', requestUpdate);
  reduced.addEventListener('change',requestUpdate);
  document.fonts.ready.then(requestUpdate);
  paint();

  if ('IntersectionObserver' in window && !reduced.matches) {
    const enter = new IntersectionObserver(entries => {
      for (const item of entries) if (item.isIntersecting) {
        item.target.classList.add('entering');
        item.target.addEventListener('animationend', () => item.target.classList.remove('entering'), {once:true});
        enter.unobserve(item.target);
      }
    }, {rootMargin:'0px 0px 35px'});
    all('[data-reveal]').forEach(item => {
      if (item.getBoundingClientRect().top > innerHeight + 20) {
        enter.observe(item);
      }
    });
    reduced.addEventListener('change', () => {
      enter.disconnect();
      all('.entering').forEach(item => item.classList.remove('entering'));
    }, {once:true});
  }
  let printState;
  window.addEventListener('beforeprint', () => {
    printState = rows.map(row => row.open);
    rows.forEach(row => row.open = true);
  });
  window.addEventListener('afterprint', () => {
    if (printState) rows.forEach((row,i) => row.open = printState[i]);
  });
})();
