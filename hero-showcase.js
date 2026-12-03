import { getLanguage, t } from './i18n.js?v=20261203-v0890-public';

const viewer = document.querySelector('[data-hero-profile]');
if (viewer) {
  const roster = viewer.closest('#personagens');
  const stage = viewer.querySelector('.profile-scene');
  const sprite = viewer.querySelector('[data-profile-sprite]');
  const drag = viewer.querySelector('[data-profile-drag]');
  const directions = viewer.querySelector('[data-profile-dots]');
  const skillTabs = viewer.querySelector('[data-profile-skills]');
  const skillDetail = viewer.querySelector('#skill-detail');
  const skillIcon = viewer.querySelector('[data-profile-skill-icon]');
  const skillName = viewer.querySelector('[data-profile-skill-name]');
  const skillMeta = viewer.querySelector('[data-profile-skill-meta]');
  const skillDescription = viewer.querySelector('[data-profile-skill-description]');
  const heading = viewer.querySelector('[data-profile-field="name"]');
  const count = roster.querySelector('[data-hero-count]');
  const status = roster.querySelector('[data-profile-status]');
  const tiles = [...roster.querySelectorAll('[data-hero-tile]')];
  const filters = [...roster.querySelectorAll('[data-hero-role]')];
  const fields = [...viewer.querySelectorAll('[data-profile-field]')];
  const relative = new URL('./assets/heroes-360/', import.meta.url);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let dataPromise;
  let hero;
  let direction = 0;
  let selectedSkill = 0;
  let group = 'todos';
  let gesture = null;

  const translate = value => value[getLanguage()] || value['pt-BR'];
  const asset = (entry, file) => new URL(entry.slug + '/' + file + '?v=20261203-v0890', relative).href;
  const circle = value => ((value % 8) + 8) % 8;

  function setDirection(value) {
    direction = circle(value);
    sprite.style.backgroundPosition = (direction % 4) * 100 / 3 + '% ' + Math.floor(direction / 4) * 100 + '%';
    sprite.setAttribute('aria-label', hero.name + ' · ' + direction * 45 + '°');
    for (const [index, dot] of [...directions.children].entries()) {
      dot.setAttribute('aria-pressed', String(direction === index));
      dot.setAttribute('aria-label', t('Vista') + ' ' + index * 45 + '°');
    }
  }

  for (let index = 0; index < 8; index++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => setDirection(index));
    directions.append(button);
  }

  function setSkill(index) {
    selectedSkill = index;
    const skill = hero.skills[index];
    for (const [i, button] of [...skillTabs.children].entries()) {
      button.setAttribute('aria-selected', String(i === index));
      button.tabIndex = i === index ? 0 : -1;
      button.title = translate(hero.skills[i].name);
      button.setAttribute('aria-label', button.title);
    }
    skillDetail.setAttribute('aria-labelledby', skillTabs.children[index].id);
    skillIcon.src = asset(hero, 'skills/' + skill.id + '.webp');
    skillName.textContent = translate(skill.name);
    const meta = [t(skill.type === 'passive' ? 'Passiva' : 'Ativa'), t('Nv.') + ' ' + skill.level];
    if (skill.cooldown > 0) {
      const duration = new Intl.NumberFormat(getLanguage()).format(skill.cooldown);
      meta.push(t('Recarga de') + ' ' + duration + ' s');
    }
    skillMeta.textContent = meta.join(' · ');
    skillDescription.textContent = translate(skill.description);
  }

  function syncText() {
    count.textContent = tiles.filter(tile => !tile.hidden).length + ' ' + t('heróis');
    if (!hero) return;
    for (const field of fields) {
      const value = hero[field.dataset.profileField];
      field.textContent = typeof value === 'string' ? value : translate(value);
    }
    setDirection(direction);
    setSkill(selectedSkill);
  }

  function show(entry) {
    hero = entry;
    direction = selectedSkill = 0;
    viewer.dataset.activeHero = hero.slug;
    viewer.style.setProperty('--profile-accent', '#' + hero.accent);
    stage.style.setProperty('--profile-background', 'url("' + asset(hero, 'cenario.webp') + '")');
    sprite.style.setProperty('--profile-atlas', 'url("' + asset(hero, 'vistas.webp') + '")');
    sprite.style.setProperty('--profile-cell', hero.cell.join(' / '));
    const buttons = hero.skills.map((skill, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.id = 'hero-skill-' + index;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', skillDetail.id);
      const icon = document.createElement('img');
      icon.src = asset(hero, 'skills/' + skill.id + '.webp');
      icon.width = icon.height = 96;
      icon.alt = '';
      button.append(icon);
      button.addEventListener('click', () => setSkill(index));
      return button;
    });
    skillTabs.replaceChildren(...buttons);
    for (const tile of tiles) {
      const link = tile.querySelector('[data-hero-pick]');
      if (tile.dataset.heroTile === hero.slug) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    viewer.hidden = false;
    status.hidden = true;
    viewer.removeAttribute('aria-busy');
    syncText();
  }

  function load() {
    if (!dataPromise) {
      dataPromise = fetch(new URL('./data/hero-fichas.json?v=20261203-v0890', import.meta.url))
        .then(response => {
          if (!response.ok) throw new Error('Hero data HTTP ' + response.status);
          return response.json();
        })
        .then(payload => {
          if (payload.version !== 1 || payload.heroes?.length !== tiles.length) throw new Error('Invalid hero catalog');
          return new Map(payload.heroes.map(entry => [entry.slug, entry]));
        })
        .catch(error => {
          dataPromise = undefined;
          throw error;
        });
    }
    return dataPromise;
  }

  let requestId = 0;
  async function open(slug, jump = false) {
    const request = ++requestId;
    viewer.setAttribute('aria-busy', 'true');
    try {
      const entries = await load();
      if (request !== requestId) return;
      const entry = entries.get(slug) || entries.get('mira');
      if (hero !== entry) show(entry);
      else viewer.removeAttribute('aria-busy');
      if (jump) viewer.scrollIntoView({ behavior: reduceMotion.matches ? 'instant' : 'smooth', block: 'start' });
    } catch {
      if (request !== requestId) return;
      viewer.removeAttribute('aria-busy');
      status.textContent = t('Não foi possível carregar a ficha. Escolha um herói para tentar de novo.');
      status.hidden = false;
    }
  }

  function getDeepLink() {
    return location.hash.startsWith('#heroi-') ? location.hash.slice(7) : '';
  }

  function remember(slug) {
    history.replaceState(history.state, '', '#heroi-' + slug);
  }

  for (const tile of tiles) {
    const link = tile.querySelector('[data-hero-pick]');
    link.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      remember(tile.dataset.heroTile);
      open(tile.dataset.heroTile, true);
    });
  }

  for (const button of filters) {
    button.addEventListener('click', () => {
      group = button.dataset.heroRole;
      for (const option of filters) option.setAttribute('aria-pressed', String(option === button));
      for (const tile of tiles) tile.hidden = group !== 'todos' && tile.dataset.heroCategory !== group;
      const first = tiles.find(tile => !tile.hidden);
      if (first && (!hero || !tiles.some(tile => tile.dataset.heroTile === hero.slug && !tile.hidden))) {
        remember(first.dataset.heroTile);
        open(first.dataset.heroTile);
      }
      syncText();
    });
  }

  for (const button of viewer.querySelectorAll('[data-profile-turn]')) {
    button.addEventListener('click', () => setDirection(direction + Number(button.dataset.profileTurn)));
  }
  drag.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    setDirection(direction + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  drag.addEventListener('pointerdown', event => {
    if (event.button !== 0 || gesture || !event.isPrimary) return;
    gesture = { id: event.pointerId, start: event.clientX, direction };
    drag.setPointerCapture(event.pointerId);
  });
  drag.addEventListener('pointermove', event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const step = Math.max(20, drag.clientWidth / 8);
    setDirection(gesture.direction + Math.round((event.clientX - gesture.start) / step));
  });
  drag.addEventListener('lostpointercapture', () => { gesture = null; });

  skillTabs.addEventListener('keydown', event => {
    const length = hero.skills.length;
    let next;
    if (event.key === 'ArrowRight') next = (selectedSkill + 1) % length;
    else if (event.key === 'ArrowLeft') next = (selectedSkill + length - 1) % length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = length - 1;
    else return;
    event.preventDefault();
    setSkill(next);
    skillTabs.children[next].focus();
  });

  document.addEventListener('astraforge:languagechange', syncText);
  window.addEventListener('hashchange', () => {
    const slug = getDeepLink();
    if (slug) open(slug, true);
  });
  const slug = getDeepLink();
  if (slug || !('IntersectionObserver' in window)) open(slug || 'mira', Boolean(slug));
  else {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      if (!dataPromise) open('mira');
    }, { rootMargin: '480px' });
    observer.observe(roster);
  }
}
