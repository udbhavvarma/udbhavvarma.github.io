// Hairline line figures (vendor/hairline, MIT).
// Hero: one figure per verb in the headline (shape, build, scale), joined by a path.
// Projects: one figure per card.
import { format, exploded, relay, loupe, branches, lockers, stack, sieve } from './vendor/hairline/hairline.js';

const figures = { format, exploded, relay, loupe, branches, lockers, stack, sieve };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const hero = document.getElementById('hero');
const stage = hero?.querySelector('.hero-stage');
if (stage) {
  // All three figures stay on screen. A dot runs along the path between them,
  // and the figure it reaches lights up with its verb in the headline.
  const verbs = ['shape', 'build', 'scale'];
  stage.querySelectorAll('.hero-figure[data-figure]').forEach((el) => {
    figures[el.dataset.figure]?.(el, { theme: 'dark', intensity: 1, play: !reduceMotion });
  });

  const line = stage.querySelector('#hero-path-line');
  const runner = stage.querySelector('.hero-runner');
  const total = line.getTotalLength();
  // Where the dot rests for each verb: the length along the path of that verb's node.
  // The path has a gap across the middle figure, so the dot slips behind it.
  const [a, b] = ['shape', 'build'].map((v) => stage.querySelector(`.hero-node[data-stop="${v}"]`));
  const first = Math.hypot(b.cx.baseVal.value - a.cx.baseVal.value, b.cy.baseVal.value - a.cy.baseVal.value);
  const stops = [0, first, total];
  let at = 0;
  let current = 0;
  let timer = null;
  let frame = 0;

  const place = (d) => {
    const p = line.getPointAtLength(d);
    runner.setAttribute('cx', p.x);
    runner.setAttribute('cy', p.y);
  };
  const runTo = (target) => {
    cancelAnimationFrame(frame);
    if (reduceMotion) { at = target; place(at); return; }
    const from = at;
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 900);
      at = from + (target - from) * (1 - Math.pow(1 - t, 3));
      place(at);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };
  const show = (i) => {
    current = i;
    hero.dataset.verb = verbs[i];
    runTo(stops[i]);
  };
  const start = () => {
    if (reduceMotion || timer) return;
    timer = setInterval(() => show((current + 1) % verbs.length), 3200);
  };
  const stop = () => { clearInterval(timer); timer = null; };

  show(0);
  start();

  const hold = (verb) => { stop(); show(verbs.indexOf(verb)); };
  hero.querySelectorAll('.verb[data-verb]').forEach((word) => {
    word.addEventListener('pointerenter', () => hold(word.dataset.verb));
    word.addEventListener('pointerleave', start);
  });
  stage.querySelectorAll('.hero-figure').forEach((fig) => {
    fig.addEventListener('pointerenter', () => hold(fig.dataset.verb));
    fig.addEventListener('pointerleave', start);
  });
}

document.querySelectorAll('.project-figure[data-figure]').forEach((box) => {
  const make = figures[box.dataset.figure];
  const mount = box.querySelector('.project-figure-mount');
  if (!make || !mount) return;
  make(mount, { theme: 'light', intensity: 0.6 });
});

// The picture sits above the card's button or link; a click on it opens the card too.
document.querySelectorAll('.project-figure').forEach((box) => {
  box.addEventListener('click', () => box.parentElement.querySelector('button[data-story], a').click());
});
