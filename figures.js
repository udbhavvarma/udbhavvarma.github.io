// Hairline line figures (vendor/hairline, MIT): one in the hero, one per project card.
import { terrain, exploded, loupe, branches, lockers, format } from './vendor/hairline/hairline.js';

const figures = { terrain, exploded, loupe, branches, lockers, format };

const hero = document.querySelector('.hero-figure[data-figure]');
if (hero && figures[hero.dataset.figure]) {
  figures[hero.dataset.figure](hero, {
    theme: 'dark',
    intensity: 1,
    play: hero.hasAttribute('data-play'),
    label: hero.dataset.label,
  });
}

document.querySelectorAll('.project-figure[data-figure]').forEach((box) => {
  const make = figures[box.dataset.figure];
  const mount = box.querySelector('.project-figure-mount');
  if (!make || !mount) return;
  make(mount, { theme: 'light', intensity: 0.6 });
  // The figure sits above the card's button; a click on it picks the card too.
  box.addEventListener('click', () => box.parentElement.querySelector('button[data-story]')?.click());
});
