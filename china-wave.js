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

// Keep the sun and branch points on the same curved guide.
const main = document.querySelector('main');
const tide = main.querySelector('.tide');
const surge = tide.querySelector('.surge');
const nodes = [...main.querySelectorAll('.node')];
const gaps = tide.querySelector('#marker-gaps');
const track = main.querySelector('.pathway');
const dock = document.querySelector('.mobile-price');
const price = document.getElementById('price');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width:760px)');
const sections = ['coach','kids','contacts'].map(id => document.getElementById(id));
const navLinks = [...menu.querySelectorAll('nav a')];
const clamp = n => Math.max(0, Math.min(1, n));
let start, distance, stops, amplitude, wavelength, maxScroll, scheduleTop, scheduleLength;
let heroEnd, priceTop, intervals, frame, oldTime, position = 0;
function sway(y) {
  return amplitude * Math.sin(y * Math.PI * 2 / wavelength);
}
function measure() {
  const width = document.documentElement.clientWidth;
  amplitude = mobile.matches ? 3.5 : width < 1100 ? 6 : 9;
  wavelength = mobile.matches ? 126 : 180;
  const axis = tide.getBoundingClientRect().left + 24;
  const anchors = nodes.map(node => {
    const dot = node.querySelector('.landmark').getBoundingClientRect();
    return {y:dot.top + scrollY + dot.height/2, x:dot.left + dot.width/2, radius:dot.width/2};
  });
  start = anchors[0].y;
  distance = anchors.at(-1).y - start;
  stops = anchors.map(point => point.y-start);
  tide.style.setProperty('--start', start - main.getBoundingClientRect().top - scrollY + 'px');
  tide.style.setProperty('--distance', distance + 'px');
  // On narrow screens the guide runs behind the markers. Leave the rings hollow.
  gaps.querySelectorAll('circle').forEach(gap=>gap.remove());
  nodes.forEach((node, i) => {
    if (mobile.matches && i < nodes.length-1) {
      const gap = document.createElementNS('http://www.w3.org/2000/svg','circle');
      gap.setAttribute('cx',24+anchors[i].x-axis);
      gap.setAttribute('cy',stops[i]);
      gap.setAttribute('r',anchors[i].radius);
      gap.setAttribute('fill','black');
      gaps.append(gap);
    }
    const reach = anchors[i].x - axis - sway(stops[i]) - (i === nodes.length-1 ? 15 : width<=960 ? 10 : 12);
    node.style.setProperty('--branch', Math.max(0,reach) + 'px');
  });
  const points = ['M24 0'];
  for (let y=3; y<distance; y+=3) points.push('L'+(24+sway(y)).toFixed(2)+' '+y);
  points.push('L'+(24+sway(distance))+' '+distance);
  tide.querySelectorAll('path.ahead,path.behind').forEach(line=>line.setAttribute('d',points.join(' ')));
  const progressBox = track.getBoundingClientRect();
  scheduleTop = progressBox.top + scrollY;
  scheduleLength = Math.max(progressBox.height,180);
  heroEnd = document.querySelector('.hero').getBoundingClientRect().bottom + scrollY;
  priceTop = price.getBoundingClientRect().top + scrollY;
  intervals = sections.map(section => {
    const box = section.getBoundingClientRect();
    return {id:'#'+section.id,top:box.top+scrollY,bottom:box.bottom+scrollY};
  });
  maxScroll = document.documentElement.scrollHeight - innerHeight;
  position = Math.min(distance,position);
  requestDraw();
}
function draw(time) {
  frame = null;
  const cursor = scrollY + innerHeight*.68;
  const normal = clamp((cursor-start)/distance);
  const finish = clamp(1-(maxScroll-scrollY)/(innerHeight*.38));
  const target = (normal+(1-normal)*finish)*distance;
  const delta = target - position;
  const elapsed = Math.min(50, Math.max(1,time-(oldTime || time-16)));
  oldTime = time;
  position = Math.abs(delta) < .35 || reduced.matches ? target : position+delta*(1-Math.exp(-elapsed/82));
  updateGuide();
  if (position !== target) requestDraw();
}
function updateGuide() {
  const headY = position+start;
  surge.style.transform = 'translate3d('+sway(position)+'px,'+position+'px,0) translate(-50%,-50%)';
  tide.querySelector('.behind').style.clipPath = 'inset(0 -20px '+Math.max(0,distance-position)+'px -20px)';
  nodes.forEach((node,i)=>node.classList.toggle('active',position+1 >= stops[i]));
  const amount = reduced.matches ? 1 : clamp((headY-scheduleTop+60)/scheduleLength);
  track.style.setProperty('--progress',amount);
  [...track.children].forEach((li,i)=>li.classList.toggle('lit',amount > i/track.children.length));
  dock.classList.toggle('visible',scrollY>heroEnd-70 && scrollY+innerHeight<priceTop+170);
  const at = scrollY+Math.max(110,innerHeight*.32);
  const active = scrollY >= maxScroll-1 ? '#contacts' : intervals.find(s=>at>=s.top && at<s.bottom)?.id || '#top';
  navLinks.forEach(link=>link.classList.toggle('current',link.hash === active));

}
function requestDraw() {
  if (frame == null) frame = requestAnimationFrame(draw);
}
window.addEventListener('scroll',requestDraw,{passive:true});
window.addEventListener('resize',measure);
reduced.addEventListener('change',measure);
new ResizeObserver(measure).observe(main);
document.fonts.ready.then(measure);
measure();
const marker = new IntersectionObserver(entries=>{
  for(const entry of entries) {
    if(entry.isIntersecting) {
      entry.target.classList.add('seen');
      marker.unobserve(entry.target);
    }
  }
});
document.querySelectorAll('mark').forEach(el=>marker.observe(el));
if(!reduced.matches) document.documentElement.classList.add('motion');
