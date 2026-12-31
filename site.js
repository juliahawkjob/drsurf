const toggle = document.querySelector('.menu');
const menu = document.querySelector('header');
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

const filters = [...document.querySelectorAll('[data-filter]')];
if (filters.length) {
  function refresh() {
    if (location.hash === "#contacts" || location.hash === "#top") return;
    const active = filters.find(btn => '#' + btn.dataset.filter === location.hash)?.dataset.filter || 'all';
    filters.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.filter === active)));
    document.querySelectorAll('[data-kind]').forEach(row => {
      row.hidden = active !== 'all' && row.dataset.kind !== active;
    });
  }
  filters.forEach(btn => btn.addEventListener('click', () => location.hash = btn.dataset.filter));
  window.addEventListener('hashchange', refresh);
  refresh();
}

const packages = [...document.querySelectorAll('[data-package]')];
function choosePackage(option) {
  packages.forEach(item => item.setAttribute('aria-pressed', String(item === option)));
  const count = option.dataset.package;
  document.querySelector('.cost strong').textContent = option.dataset.price;
  document.querySelector('.cost span').textContent = count === '7' ? '1 сессия в день' : '2 сессии в день';
  const message = 'Юра, привет! Интересует кемп на Хайнане 7–13 марта 2027, пакет на ' + count + ' сессий. Есть свободные места?';
  document.querySelector('.booking').href = 'https://t.me/drsurfbali?text=' + encodeURIComponent(message);
}
if (packages.length) {
  choosePackage(packages[0]);
  packages.forEach(item => item.addEventListener('click', () => choosePackage(item)));
}

// Measure anchor points only on layout changes. The moving dot follows scroll position.
const main = document.querySelector('main');
const rail = document.querySelector('.rail');
const stroke = rail.querySelector('.stroke');
const nodes = [...document.querySelectorAll('.node')];
const path = document.querySelector('.pathway');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const dock = document.querySelector('.mobile-price');
let start, end, points, trackStart, trackLength, frame, maxScroll, heroBottom, priceTop;
let progress = 0;
const clamp = n => Math.max(0, Math.min(n, 1));

function measure() {
  maxScroll = document.documentElement.scrollHeight - innerHeight;
  if (dock) {
    heroBottom = document.querySelector('.hero').getBoundingClientRect().bottom + scrollY;
    priceTop = document.querySelector('#price').getBoundingClientRect().top + scrollY;
  }
  const axis = rail.getBoundingClientRect().left + 1;
  points = nodes.map(node => {
    const box = node.getBoundingClientRect();
    const style = getComputedStyle(node, '::after');
    const offset = parseFloat(style.left);
    node.style.setProperty('--branch', Math.max(0, box.left + offset - axis) + 'px');
    return scrollY + box.top + parseFloat(style.top);
  });
  start = points[0];
  end = points.at(-1);
  rail.style.setProperty('--start', (start - main.getBoundingClientRect().top - scrollY) + 'px');
  rail.style.setProperty('--distance', (end - start) + 'px');
  if (path) {
    const box = path.getBoundingClientRect();
    trackStart = box.top + scrollY;
    trackLength = Math.max(180, box.height);
  }
  schedule();
}

function draw() {
  frame = null;
  const cursor = scrollY + innerHeight * .68;
  const atEnd = clamp(1 - (maxScroll - scrollY) / (innerHeight * .38));
  const normal = clamp((cursor - start) / (end - start));
  const target = reduceMotion.matches ? 1 : normal + (1 - normal) * atEnd;
  if (dock) dock.classList.toggle('visible', scrollY > heroBottom - 80 && scrollY + innerHeight < priceTop + 210);
  const delta = target - progress;
  progress = Math.abs(delta * (end - start)) < .3 || reduceMotion.matches ? target : progress + delta * .16;
  const depth = progress * (end - start);
  rail.classList.toggle('finished', progress === 1);
  stroke.style.height = depth + 'px';
  nodes.forEach((node, i) => node.classList.toggle('active', points[i] <= start + depth + 2));
  if (path) {
    const t = reduceMotion.matches ? 1 : clamp((start + depth - trackStart + 56) / trackLength);
    path.style.setProperty('--progress', t);
    [...path.children].forEach((li, i) => li.classList.toggle('lit', t > i / path.children.length));
  }
  if (progress !== target) schedule();
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(draw);
}
window.addEventListener('scroll', schedule, {passive:true});
window.addEventListener('resize', measure);
reduceMotion.addEventListener('change', measure);
new ResizeObserver(measure).observe(main);
document.fonts.ready.then(measure);
measure();

const highlight = new IntersectionObserver(entries => {
  for (const {target,isIntersecting} of entries) {
    if (isIntersecting) {
      target.classList.add('seen');
      highlight.unobserve(target);
    }
  }
});
document.querySelectorAll('mark').forEach(word => highlight.observe(word));
if (!reduceMotion.matches) document.documentElement.classList.add('motion');
