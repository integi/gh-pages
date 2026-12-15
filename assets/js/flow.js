(() => {
  const flow = document.querySelector('.flow');
  if (!flow) return;

  const start = flow.closest('#start');
  const original = start.querySelector('.art');
  const scenes = Array.from(flow.querySelectorAll('[data-scene]'));
  const all = selector => Array.from(flow.querySelectorAll(selector));
  const nodes = all('[data-channel],[data-endpoint]');
  const endpoints = all('[data-endpoint]');
  const systems = new Set(endpoints.map(button => button.dataset.endpoint));
  const choices = all('[data-way]');
  const lanes = all('[data-lane],[data-object]');
  const captions = all('[data-caption]');
  const play = flow.querySelector('.flow-play');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const names = { oryginal:'Oryginał', przeplyw:'Przepływ', orbita:'Orbita' };
  const url = new URL(location.href);
  const preferred = url.searchParams.get('grafika') || document.body.dataset.compare;
  const compare = Object.hasOwn(names, preferred);
  const first = compare ? preferred : flow.dataset.default;
  let variant;
  let pinned = 'all';
  let pointed;
  let direction = 'in';
  let paused = reduced.matches;
  let onscreen = true;
  let panel;

  // Keep the preview selector separate from the public content.
  if (compare) {
    panel = document.createElement('aside');
    panel.className = 'compare';
    panel.setAttribute('aria-label','Porównanie grafik');
    panel.innerHTML = '<span>Wariant grafiki</span><div role="group" aria-label="Wariant grafiki"></div>';
    for (const [value,name] of Object.entries(names)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.design = value;
      button.textContent = name;
      button.addEventListener('click', () => {
        select(value);
        if (location.protocol !== 'file:') {
          const next = new URL(location.href);
          next.searchParams.set('grafika',value);
          history.replaceState(null, '', next);
        }
      });
      panel.lastElementChild.append(button);
    }
    document.querySelector('.site-head').before(panel);
  }

  function showChannel() {
    const current = pointed || pinned;
    const channel = systems.has(current) ? 'all' : current;
    const captionKey = (systems.has(current) ? 'systems' : direction) + '-' + current;
    flow.dataset.channel = channel;
    for (const el of lanes) {
      const id = el.dataset.lane || el.dataset.object;
      el.classList.toggle('is-muted', channel !== 'all' && id !== channel && id !== 'erp');
      el.classList.toggle('is-chosen', channel === id);
    }
    for (const button of nodes) {
      const id = button.dataset.channel || button.dataset.endpoint;
      if (id !== 'hub') {
        button.setAttribute('aria-pressed',String(id === pinned));
        button.classList.toggle('is-chosen',current === id);
      }
    }
    for (const caption of captions) caption.hidden = caption.dataset.caption !== captionKey;
  }

  function playback() {
    flow.classList.toggle('paused',paused);
    flow.classList.toggle('stopped',!onscreen || document.hidden || flow.hidden);
    play.title = paused ? 'Odtwórz animację' : 'Wstrzymaj animację';
    play.setAttribute('aria-label',play.title);
  }

  function select(name) {
    variant = Object.hasOwn(names, name) ? name : 'oryginal';
    if (variant !== 'przeplyw' && pinned === 'external') pinned = 'all';
    start.dataset.illustration = variant;
    original.hidden = variant !== 'oryginal';
    flow.hidden = !original.hidden;
    scenes.forEach(scene => scene.hidden = scene.dataset.scene !== variant);
    panel?.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.design === variant));
    });
    pointed = null;
    showChannel();
    playback();
  }

  for (const button of nodes) {
    const key = button.dataset.channel || button.dataset.endpoint;
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && button.dataset.channel && key !== 'hub') {
        pointed = key;
        showChannel();
      }
    });
    button.addEventListener('pointerleave', () => {
      if (pointed === key) { pointed = null; showChannel(); }
    });
    button.addEventListener('click', () => {
      pinned = key === 'hub' || pinned === key ? 'all' : key;
      pointed = null;
      showChannel();
    });
  }
  const transfer = flow.querySelector('[data-scene=przeplyw]');
  function setDirection(way) {
    // Mirror the cycle when reversing so that a moving or paused dot stays in place.
    if (way !== direction && variant === 'przeplyw' && transfer.getAnimations) {
      for (const animation of transfer.getAnimations({subtree:true})) {
        if (!animation.effect.target.matches('.net-wave, .net-join')) continue;
        const {duration,delay} = animation.effect.getTiming();
        const elapsed = (animation.currentTime - delay) % duration;
        animation.currentTime = delay + 2 * duration - elapsed;
      }
    }
    direction = way;
    flow.dataset.direction = direction;
    for (const endpoint of endpoints) {
      const isSource = (endpoint.dataset.endpoint === 'external') === (way === 'in');
      const role = isSource ? 'Źródło danych' : 'Odbiorca danych';
      const detail = endpoint.querySelector('small');
      if (detail) detail.textContent = role;
      endpoint.classList.toggle('is-source',isSource);
    }
    choices.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.way === way)));
    pointed = null;
    showChannel();
  }
  choices.forEach(button => button.addEventListener('click', () => setDirection(button.dataset.way)));
  flow.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      pinned = 'all';
      pointed = null;
      showChannel();
    }
  });
  play.addEventListener('click', () => { paused = !paused; playback(); });
  reduced.addEventListener('change', () => { paused = reduced.matches; playback(); });
  document.addEventListener('visibilitychange',playback);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onscreen = entry.isIntersecting;
      playback();
    }).observe(flow);
  }
  setDirection(direction);
  select(first);
})();
