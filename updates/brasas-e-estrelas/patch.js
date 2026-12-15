// The two sprite sheets use four columns and two rows, at different resolutions.
for (const viewer of document.querySelectorAll('.viewer')) {
  const spin = viewer.querySelector('.spin');
  const sprite = spin.querySelector('img');
  const [prev, next] = viewer.querySelectorAll('button');
  const angle = viewer.querySelector('output');
  let frame = 0;
  let start;
  function turn(step) {
    frame = (frame + step + 8) % 8;
    sprite.style.transform = `translate(${-(frame % 4) * 25}%, ${frame < 4 ? 0 : -50}%)`;
    angle.value = frame * 45 + '°';
  }
  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  spin.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    spin.setPointerCapture(event.pointerId);
    start = event.clientX;
  });
  spin.addEventListener('pointermove', event => {
    if (!spin.hasPointerCapture(event.pointerId)) return;
    const distance = event.clientX - start;
    if (Math.abs(distance) >= 24) {
      turn(Math.sign(distance));
      start = event.clientX;
    }
  });
  viewer.querySelector('.controls').hidden = false;
}

const dialog = document.querySelector('dialog');
if (dialog.showModal) {
  const enlarged = dialog.querySelector('img');
  for (const link of document.querySelectorAll('.shot')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      enlarged.src = link.href;
      enlarged.alt = link.querySelector('img').alt;
      dialog.querySelector('p').textContent = link.nextElementSibling.textContent;
      dialog.showModal();
    });
  }
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}

// Keep the chapter and the portal language when following the language link.
const alternate = document.querySelector('.lang');
alternate.addEventListener('click', () => {
  alternate.hash = location.hash;
  try { localStorage.setItem('astraforge_site_language_v1', alternate.hreflang); } catch { /* Optional */ }
});

const chapters = [...document.querySelectorAll('article section')];
const links = [...document.querySelectorAll('.index a')];
function highlight() {
  const current = chapters.filter(section => section.getBoundingClientRect().top <= innerHeight * .25).length - 1;
  links.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
highlight();
document.addEventListener('scroll', highlight, { passive: true });
window.addEventListener('resize', highlight);
