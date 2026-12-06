// One Hairline line figure per project card (vendor/hairline, MIT).
import { loupe, branches, lockers, format } from './vendor/hairline/hairline.js';

const figures = { loupe, branches, lockers, format };

document.querySelectorAll('.project-figure[data-figure]').forEach((box) => {
  const make = figures[box.dataset.figure];
  const mount = box.querySelector('.project-figure-mount');
  if (!make || !mount) return;
  make(mount, { theme: 'light', intensity: 0.6 });
  // The figure sits above the card's button; a click on it picks the card too.
  box.addEventListener('click', () => box.parentElement.querySelector('button[data-story]')?.click());
});
