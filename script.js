// Año en el footer
document.getElementById('year').textContent = new Date().getFullYear();

// Nav: fondo al hacer scroll
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Menú móvil
const toggle = document.getElementById('navToggle');
const links = document.getElementById('navLinks');
toggle.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
});
links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  links.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}));

// Aparición suave al hacer scroll
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

/* ================= Efectos ================= */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

// Barra de progreso de scroll
const progressBar = document.getElementById('scrollProgress');
const updateProgress = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  progressBar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
};
updateProgress();
window.addEventListener('scroll', updateProgress, { passive: true });

// Texto que se "descifra" (scramble)
const GLYPHS = '!<>-_/[]{}=+*^?#01ABCDEF';
function scramble(el) {
  const final = el.dataset.text || el.textContent;
  el.dataset.text = final;
  if (reduceMotion) return;
  const total = 26;
  let frame = 0;
  const step = () => {
    const k = frame / total;
    el.textContent = [...final].map((ch, i) => {
      if (ch === ' ' || i / final.length < k) return ch;
      return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
    }).join('');
    if (frame++ < total) requestAnimationFrame(step);
    else el.textContent = final;
  };
  step();
}
const scrambleIO = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) { scramble(e.target); scrambleIO.unobserve(e.target); }
  });
}, { threshold: 0.6 });
document.querySelectorAll('[data-scramble]').forEach(el => scrambleIO.observe(el));

// Contadores animados
const countIO = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = e.target, end = +el.dataset.count, suffix = el.dataset.suffix || '';
    if (reduceMotion) return;
    const t0 = performance.now(), dur = 1400;
    const tick = now => {
      const k = Math.min((now - t0) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suffix;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}, { threshold: 0.8 });
document.querySelectorAll('[data-count]').forEach(el => countIO.observe(el));

// Efectos que solo responden al cursor (no se mueven solos), así que se
// mantienen incluso con "reducir movimiento" activado.
if (finePointer) {
  // Halo que sigue al cursor
  const glow = document.getElementById('cursorGlow');
  let gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy;
  window.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; glow.classList.add('on'); }, { passive: true });
  document.addEventListener('pointerleave', () => glow.classList.remove('on'));
  (function loop() {
    gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
    glow.style.transform = `translate(${gx}px, ${gy}px)`;
    requestAnimationFrame(loop);
  })();

  // Foco de luz en tarjetas (spotlight)
  document.querySelectorAll('.project, .mini, .card, .stack-col, .contact').forEach(card => {
    card.classList.add('spotlight');
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  // Foto holográfica con inclinación 3D
  const holo = document.getElementById('holoCard');
  holo.addEventListener('pointermove', e => {
    const r = holo.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    holo.style.setProperty('--rx', `${(0.5 - py) * 16}deg`);
    holo.style.setProperty('--ry', `${(px - 0.5) * 18}deg`);
    holo.style.setProperty('--px', `${px * 100}%`);
    holo.style.setProperty('--py', `${py * 100}%`);
    holo.classList.add('active');
  });
  holo.addEventListener('pointerleave', () => {
    holo.classList.remove('active');
    holo.style.setProperty('--rx', '0deg');
    holo.style.setProperty('--ry', '0deg');
  });

  // Botones magnéticos
  document.querySelectorAll('.magnetic').forEach(btn => {
    btn.addEventListener('pointermove', e => {
      const r = btn.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      btn.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
  });
}
