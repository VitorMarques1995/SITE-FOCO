const header = document.querySelector('header');
const menu = document.querySelector('#menu');
const toggle = document.querySelector('.toggle');
const links = Array.from(menu.querySelectorAll('a'));
const sections = links.filter(link => link.getAttribute('href').startsWith('#'))
  .map(link => document.getElementById(link.hash.slice(1)));

function setMenu(open) {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}

toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) setMenu(false);
});

let current;
function updateNavigation() {
  if (!sections.length) return;
  const threshold = header.offsetHeight + 50;
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const active = atBottom ? sections.length - 1 :
    sections.filter(section => section.getBoundingClientRect().top <= threshold).length - 1;
  const link = links[Math.max(0, active)];
  if (link === current) return;
  current?.removeAttribute('aria-current');
  link.setAttribute('aria-current', 'location');
  current = link;
}

window.addEventListener('scroll', updateNavigation, { passive: true });
window.addEventListener('resize', () => {
  if (window.innerWidth > 940) setMenu(false);
  updateNavigation();
});
updateNavigation();

function setupNetworks(section) {
  const viewport = section.querySelector('.networks-window');
  const track = viewport.firstElementChild;
  const list = track.firstElementChild;
  const count = list.children.length;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // As cópias cobrem a passagem pela última marca nos dois sentidos.
  const copy = list.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  track.append(copy, copy.cloneNode(true));
  track.style.setProperty('--count', count);
  section.classList.add('is-ready');
  section.setAttribute('aria-roledescription', 'carrossel');

  const step = 4800;
  const loop = track.animate(
    [{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }],
    { duration: count * step, iterations: Infinity }
  );
  let visible = false;
  let movement;
  let touch;

  function updatePlayback() {
    if (reducedMotion.matches || !visible || movement) loop.pause();
    else loop.play();
  }

  function move(direction) {
    const start = (loop.currentTime / step) % count;
    const end = Math.round(start) + direction;
    const offset = position => 'translateX(' + (-100 * position / count) + '%)';
    movement?.cancel();
    loop.pause();
    loop.currentTime = ((end + count) % count) * step;
    // A lista se repete após uma volta. Usar o deslocamento relativo evita saltos na emenda.
    const base = direction < 0 && end < 0 ? count : 0;
    movement = track.animate(
      [{ transform: offset(start + base) }, { transform: offset(end + base) }],
      { duration: reducedMotion.matches ? 0 : 420, easing: 'ease-out' }
    );
    movement.onfinish = event => {
      if (event.target !== movement) return;
      movement = null;
      updatePlayback();
    };
  }

  reducedMotion.addEventListener('change', updatePlayback);
  section.querySelector('.networks-prev').addEventListener('click', () => move(-1));
  section.querySelector('.networks-next').addEventListener('click', () => move(1));
  section.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    touch = { x: event.clientX, y: event.clientY };
  });
  viewport.addEventListener('pointerup', event => {
    if (!touch || !event.isPrimary) return;
    const dx = event.clientX - touch.x;
    const dy = event.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > Math.max(30, Math.abs(dy))) move(dx < 0 ? 1 : -1);
  });
  viewport.addEventListener('pointercancel', () => { touch = null; });
  updatePlayback();
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  }).observe(viewport);
}

function setupComparison(comparison) {
  const slider = comparison.querySelector('input');
  function compareShelves() {
    const percent = slider.valueAsNumber;
    comparison.style.setProperty('--cut', percent + '%');
    slider.setAttribute('aria-valuetext', percent + '% antes, ' + (100 - percent) + '% depois');
    comparison.querySelector('.tag').hidden = percent < 22;
    comparison.querySelector('.right').hidden = percent > 78;
  }
  slider.addEventListener('input', compareShelves);
  window.addEventListener('pageshow', compareShelves);
  compareShelves();
}

function setupQuote(options) {
  const selection = document.querySelector('#selection');
  const contactLinks = document.querySelectorAll('a[href^="https://wa.me/"]');
  const initialLink = document.querySelector('#quote').href;
  const serviceList = new Intl.ListFormat('pt-BR', { type: 'conjunction' });
  function updateQuote() {
    const items = Array.from(options.querySelectorAll('input:checked'), input => input.value);
    const url = new URL(initialLink);
    if (items.length) {
      const list = serviceList.format(items.map(item => item.toLowerCase()));
      url.searchParams.set('text', 'Olá, FOCO! Gostaria de um orçamento para ' + list + '.');
    }
    contactLinks.forEach(link => { link.href = url.href; });
    selection.textContent = items.length === 1 ? '1 serviço selecionado' :
      items.length ? items.length + ' serviços selecionados' : '';
  }
  options.addEventListener('change', updateQuote);
  updateQuote();
  window.addEventListener('pageshow', updateQuote);
}

const networks = document.querySelector('.networks');
if (networks) setupNetworks(networks);
const comparison = document.querySelector('.compare');
const options = document.querySelector('.options');
if (comparison) setupComparison(comparison);
if (options) setupQuote(options);
