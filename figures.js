// Hairline line figures (vendor/hairline, MIT).
// Hero: one figure per verb in the headline (shape, build, scale), taking turns.
// Projects: one figure per card.
import { format, exploded, relay, loupe, branches, lockers } from './vendor/hairline/hairline.js';

const figures = { format, exploded, relay, loupe, branches, lockers };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const hero = document.getElementById('hero');
const stage = hero?.querySelector('.hero-stage');
if (stage) {
  const verbs = ['shape', 'build', 'scale'];
  const mounted = {};
  stage.querySelectorAll('.hero-figure[data-figure]').forEach((el) => {
    const make = figures[el.dataset.figure];
    if (make) mounted[el.dataset.verb] = make(el, { theme: 'dark', intensity: 1 });
  });

  let current = 0;
  let timer = null;
  const show = (i) => {
    current = i;
    const verb = verbs[i];
    hero.dataset.verb = verb;
    for (const v of verbs) mounted[v]?.update({ play: v === verb && !reduceMotion });
  };
  const start = () => {
    if (reduceMotion || timer) return;
    timer = setInterval(() => show((current + 1) % verbs.length), 4200);
  };
  const stop = () => { clearInterval(timer); timer = null; };

  show(0);
  start();

  // Pointing at a verb, or at the stage, holds the cycle so the figure can be played with.
  hero.querySelectorAll('.verb[data-verb]').forEach((word) => {
    word.addEventListener('pointerenter', () => { stop(); show(verbs.indexOf(word.dataset.verb)); });
    word.addEventListener('pointerleave', start);
  });
  stage.addEventListener('pointerenter', stop);
  stage.addEventListener('pointerleave', start);
}

document.querySelectorAll('.project-figure[data-figure]').forEach((box) => {
  const make = figures[box.dataset.figure];
  const mount = box.querySelector('.project-figure-mount');
  if (!make || !mount) return;
  make(mount, { theme: 'light', intensity: 0.6 });
  // The figure sits above the card's button; a click on it picks the card too.
  box.addEventListener('click', () => box.parentElement.querySelector('button[data-story]')?.click());
});
