/* Enhancements use local illustrative data; no account or delivery is created. */
(() => {
  const menu = document.querySelector('.mobile-navigation');
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });

  const permissionStates = {
    waiting: ['Mum answers the door.', 'Didi is asleep. The rider needs the code on her phone to release the parcel.'],
    planned: ['Mum has her own code.', 'In the proposed flow, Didi nominated Mum before dispatch. The courier can verify Mum for this parcel.'],
  };
  const permissionButtons = [...document.querySelectorAll('[data-permission]')];
  permissionButtons.forEach(button => button.addEventListener('click', () => {
    const state = button.dataset.permission;
    const [title, explanation] = permissionStates[state];
    document.getElementById('handoff-status').textContent = title;
    document.getElementById('handoff-explanation').textContent = explanation;
    document.querySelector('.handoff-result').dataset.state = state;
    permissionButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  }));

})();

/* Each chapter is an editorial reconstruction, not a live product session. */
(() => {
  const stories = {
    'drizzle': {
      name: 'Drizzle', chapters: [
        ['Why should a store owner have to learn Langfuse?', 'I use Langfuse to evaluate a conversational AI product. Even with access to the traces, I still have to write judge prompts, define what counts as a failure and check the verdicts. A Shopify founder deciding whether to keep a support bot has a store to run.', 'The design question', 'Could a founder upload a chat export and see how often the bot promised a delivery date it couldn’t verify?', 'Saanjh · Sample chat', '“When will my new purchase arrive?”', [['Assistant', 'Your new purchase will arrive on 20th December 2026.'], ['Customer', 'I live in 782001, courier says 28th Dec.']]],
        ['Start with the file the founder already has', 'I chose a chat export as the starting point. Drizzle infers the conversation structure, redacts emails and phone numbers in the browser and suggests checks the founder can edit. Each model verdict cites the message that triggered it.', 'Cost and coverage', 'I limit each report to five checks and a random sample of up to 50 chats. That keeps inference costs predictable, but a sample can miss rare failures.', 'Sample review', 'Did the bot ask for a pincode before giving a date?', [['Pass', 'It checked the location first.'], ['Skip', 'Nobody discussed a delivery date.']]],
        ['Read the reply that failed the check', 'Of the 50 sample chats, 13 involved a delivery promise. In all 13, the bot gave a date before asking for a pincode. Open the chat to see how a customer ended up correcting it.', 'A change to try', 'Ask for the pincode, then look up the estimate. If the bot can’t verify a date, send the tracking link.', '', '', []],
        ['Would a store owner change the bot?', 'I’d give owners five minutes with their own report and ask which reply they would change. Then I’d compare a fresh sample after the edit, using the same check.', 'What I’d measure', 'How often owners agree with the flagged examples, and how often the same mistake recurs.', 'Proposed test', 'Did the next customer get a reliable date?', [['Compare', 'Similar delivery questions before and after the edit'], ['Also check', 'Did the assistant start dodging useful questions?']]],
      ],
    },
    'auxiliaire': {
      name: 'Auxiliaire', chapters: [
        ['A new PM inherits two conflicting decisions', 'Imagine joining Tiffinly, a fictional lunch service, just before launch. The pricing kickoff says a free trial is too expensive. The growth review says to ship one. You need to explain the reversal to finance, and the PM who made the call is away.', 'The missing context', 'Which assumption changed, and where did the team discuss the evidence?', 'Tiffinly · Sample meetings', '“We’re not doing a free trial.”', [['3 Nov · Pricing kickoff', 'Offer 30% off the first month.'], ['24 Nov · Growth review', 'Switch to a seven-day trial.']]],
        ['A decision needs a history', 'In V1, I linked decisions to source material, follow-up actions and later reviews. For V2, I built a transcript extraction pipeline that flags a possible reversal and preserves both versions.', 'Human review', 'The model proposes the link. A person confirms what the team actually decided before it enters the log.', 'Decision log', 'What did we rule out, and why?', [['First concern', 'People claimed free lunches more than once.'], ['New evidence', 'Phone and address checks caught repeat attempts.']]],
        ['71 of 118 trial users subscribed', 'The trial cost less per paying customer than the discount. Together with the new checks on repeat sign-ups, that changed the team’s view. Follow the two meetings to see where each reason came from.', 'Still unknown', 'The trial group had yet to reach its first renewal. The team couldn’t tell whether those customers would stay.', '', '', []],
        ['Can a teammate reconstruct the decision?', 'I’d ask someone who missed both meetings to explain the change using Auxiliaire. Then I’d compare their account with the original conversation.', 'What I’d check', 'Can they tell what changed, what evidence mattered and what the team still didn’t know?', 'Proposed test', 'Why did the team accept the risk this time?', [['Look for', 'Lower cost per paying customer and fewer repeat trials'], ['Watch for', 'An unsupported claim about renewal rates']]],
      ],
    },
    'delivery-delegate': {
      name: 'Delivery Delegate', chapters: [
        ['My sister’s parcel arrives while she’s asleep', 'Four of us order things online. Mum can be standing at the door with the rider while Didi, who placed the order, is asleep in another time zone. Her phone has the one-time password the rider needs.', 'The question', 'We knew the night before that Mum would be home. Could Didi arrange the pickup then?', 'A family delivery', 'Can Mum collect Didi’s parcel?', [['At the door', 'The rider and Mum'], ['On Didi’s phone', 'The delivery code']]],
        ['Where authorization breaks down', 'I modeled the recipient, collector and rider as separate roles. Each invitation had an expiry, a revocation path and an audit trail. Even with Mum’s acceptance on record, the rider still needed Didi’s OTP.', 'Integration constraint', 'Only the courier could issue a credential its rider would accept. That changed the design from a standalone app to a feature in order tracking.', 'Prototype', 'What would the rider see?', [['My app', 'Mum accepted the invitation.'], ['Courier’s app', 'Enter the original delivery code.']]],
        ['The change belongs in order tracking', 'On eligible shipments, the courier could let Didi nominate Mum before dispatch. Mum would get her own code for that parcel, and the rider’s app would recognise it. Try both scenarios.', 'Scope', 'The demo simulates a courier policy change. It can’t authorise a real delivery.', '', '', []],
        ['Would it save a second trip?', 'I’d propose a four-week pilot in one city. I’d compare similar eligible deliveries with and without a nominated collector, recording first attempts, doorstep time and support calls.', 'When I’d stop', 'Any rise in wrong-person deliveries or fraud claims would pause the pilot.', 'Proposed pilot', 'Could more parcels arrive on the first attempt?', [['Exclude', 'High-value and flagged shipments'], ['Allow', 'One collector per parcel, revocable until handover']]],
      ],
    },
    'low-cortisol': {
      name: 'Low Cortisol UX', chapters: [
        ['Why does a photo upload mean typing my address twice?', 'A passport applicant leaves the form to compress a scan. The session expires. Signing in again takes a minute, but recreating every field across several pages takes much longer.', 'The constraint', 'I can’t control when a government portal signs someone out. What can a browser safely recover once they return?', 'Passport Seva · Example', 'Your session has expired.', [['On your computer', 'The resized photo'], ['Back on the form', 'Blank name, date of birth and address']]],
        ['Two kinds of data, two storage rules', 'I used the Web Crypto API to derive a key from a passphrase with PBKDF2 and encrypt reusable identity fields with AES-256-GCM. Draft recovery works separately, scoped to the portal and page.', 'Privacy tradeoff', 'Drafts are stored locally without encryption. The extension excludes passwords and verification codes and offers recovery for drafts under 24 hours old.', 'Chrome extension', 'What should come back?', [['Vault', 'Selected details you can reuse'], ['Draft', 'Supported fields from this page, restorable for 24 hours']]],
        ['Try returning to the form', 'Choose a portal to see which fields the extension recognises. On the project page you can restore a sample draft and resize a photo without installing anything.', 'A boundary', 'The portal controls sign-in and session expiry. You still enter passwords and verification codes yourself.', '', '', []],
        ['What if the portal changes the form?', 'Restoring a parent’s name into the applicant field could be harder to spot than an empty box. I’d test reordered fields, renamed labels and a page that changes after a draft is saved.', 'What I’d count', 'Track incorrect entries separately from missing ones. A high recovery rate could hide a costly mismatch.', 'Proposed test', 'Can you trust each restored field?', [['Change', 'Move the parent’s name above the applicant’s.'], ['Expected', 'Restore only a confident match. Leave uncertain fields empty.']]],
      ],
    },
  };
  const labels = ['The problem', 'My decision', 'Demo', 'What I’d test'];
  const root = document.querySelector('.story-workbench');
  if (!root) return;
  const scene = root.querySelector('.story-scene');
  const choices = [...root.querySelectorAll('[data-story]')];
  const steps = [...root.querySelectorAll('[data-story-step]')];
  const prev = document.getElementById('story-prev');
  const next = document.getElementById('story-next');
  let product = 'drizzle';
  let chapter = 0;
  const board = document.getElementById('decision-board');
  const chapterHash = () => '#' + product + (chapter === 2 ? '' : '-step-' + (chapter + 1));
  function showBoard() {
    steps[chapter].focus({preventScroll: true});
    board.scrollIntoView({block:'start', behavior:'instant'});
  }
  function render(syncLocation = false) {
    const story = stories[product];
    if (syncLocation) history.replaceState(null, '', chapterHash());
    const [title, description, noteLabel, note, artifactLabel, quote, rows] = story.chapters[chapter];
    for (const [id, value] of Object.entries({ 'story-title': title.replace(/\.$/, ''), 'story-description': description, 'story-note-label': noteLabel, 'story-note': note, 'artifact-label': artifactLabel })) document.getElementById(id).textContent = value;
    document.getElementById('story-product-link').textContent = product === 'delivery-delegate' ? 'Compare pickups →' : 'Try the demo →';
    const artifact = document.getElementById('artifact-body');
    artifact.replaceChildren();
    const quoteEl = document.createElement('p');
    quoteEl.className = 'artifact-quote'; quoteEl.textContent = quote; artifact.append(quoteEl);
    rows.forEach(([label, value]) => {
      const row = document.createElement('div'); row.className = 'artifact-slip';
      const small = document.createElement('span'); small.textContent = label;
      const strong = document.createElement('strong'); strong.textContent = value;
      row.append(small, strong); artifact.append(row);
    });
    document.getElementById('story-product-link').hidden = chapter === 2;
    scene.querySelector('.story-artifact').hidden = chapter === 2;
    scene.querySelector('.story-demo').hidden = chapter !== 2;
    scene.querySelectorAll('.workbench-product').forEach(panel => { panel.hidden = panel.id !== product; });
    scene.dataset.phase = chapter; scene.dataset.product = product;
    document.getElementById('active-project-name').textContent = story.name + ' · ' + (chapter + 1) + ' of 4';
    root.querySelectorAll('[data-project-card]').forEach(card => card.classList.toggle('is-selected', card.dataset.projectCard === product));
    root.style.setProperty('--story-stage', chapter);
    root.style.setProperty('--story-column', chapter % 2);
    root.style.setProperty('--story-row', Math.floor(chapter / 2));
    root.dispatchEvent(new CustomEvent('portfolio:story-change', { detail: { product, chapter } }));
    choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.story === product)));
    steps.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.storyStep) === chapter)));
    prev.disabled = chapter === 0;
    const order = choices.map(button => button.dataset.story);
    const following = order[(order.indexOf(product) + 1) % order.length];
    next.textContent = chapter === 3 ? stories[following].name + ' →' : labels[chapter + 1] + ' →';
    next.onclick = () => navigate(chapter === 3 ? following : product, (chapter + 1) % 4);
  }
  function navigate(key, index) {
    product = key;
    chapter = index;
    render(true);
    showBoard();
  }
  document.getElementById('story-product-link').addEventListener('click', () => navigate(product, 2));
  choices.forEach(button => button.addEventListener('click', () => navigate(button.dataset.story, 0)));
  steps.forEach(button => button.addEventListener('click', () => navigate(product, Number(button.dataset.storyStep))));
  prev.addEventListener('click', () => { if (chapter > 0) navigate(product, chapter - 1); });
  document.querySelectorAll('[data-open-story]').forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    navigate(link.dataset.openStory, Number(link.dataset.openStep));
  }));
  function openProductHash() {
    const match = location.hash.slice(1).match(/^([a-z-]+?)(?:-step-([1-4]))?$/);
    if (!match || !Object.hasOwn(stories, match[1])) return;
    product = match[1];
    chapter = match[2] ? Number(match[2]) - 1 : 2;
    render();
    requestAnimationFrame(showBoard);
  }
  addEventListener('hashchange', openProductHash);
  render();
  openProductHash();
})();

(() => {
  const terminalDisclosure = document.getElementById('portfolio-terminal');
  document.querySelectorAll('.palette-options [data-command]').forEach(button => button.addEventListener('click', () => {
    if (!['theme cyberpunk', 'surprise me'].includes(button.dataset.command)) return;
    terminalDisclosure.open = true;
    terminalDisclosure.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }));
  const links = [...document.querySelectorAll('.chapter-dock a')];
  const sections = links.map(link => document.querySelector(link.hash));
  const dock = document.querySelector('.chapter-dock');
  let scheduled = false;

  /* Apple Liquid Glass — Section Accent & Backdrop Detection */
  const sectionAccents = {
    'hero': {
      accent: '#c7ff3d',
      tint: 'rgba(199, 255, 61, 0.08)',
      border: 'rgba(199, 255, 61, 0.28)',
      pill: 'rgba(199, 255, 61, 0.16)',
      text: '#c7ff3d',
      glow: 'rgba(199, 255, 61, 0.20)'
    },
    'about': {
      accent: '#c5b5ff',
      tint: 'rgba(197, 181, 255, 0.08)',
      border: 'rgba(197, 181, 255, 0.28)',
      pill: 'rgba(197, 181, 255, 0.16)',
      text: '#c5b5ff',
      glow: 'rgba(197, 181, 255, 0.20)'
    },
    'skills': {
      accent: '#91caff',
      tint: 'rgba(145, 202, 255, 0.08)',
      border: 'rgba(145, 202, 255, 0.28)',
      pill: 'rgba(145, 202, 255, 0.16)',
      text: '#91caff',
      glow: 'rgba(145, 202, 255, 0.20)'
    },
    'experience': {
      accent: '#ffd36a',
      tint: 'rgba(255, 211, 106, 0.08)',
      border: 'rgba(255, 211, 106, 0.28)',
      pill: 'rgba(255, 211, 106, 0.16)',
      text: '#ffd36a',
      glow: 'rgba(255, 211, 106, 0.20)'
    },
    'principles': {
      accent: '#ff8a70',
      tint: 'rgba(255, 138, 112, 0.08)',
      border: 'rgba(255, 138, 112, 0.28)',
      pill: 'rgba(255, 138, 112, 0.16)',
      text: '#ff8a70',
      glow: 'rgba(255, 138, 112, 0.20)'
    },
    'contact': {
      accent: '#c7ff3d',
      tint: 'rgba(199, 255, 61, 0.08)',
      border: 'rgba(199, 255, 61, 0.28)',
      pill: 'rgba(199, 255, 61, 0.16)',
      text: '#c7ff3d',
      glow: 'rgba(199, 255, 61, 0.20)'
    }
  };
  const defaultAccent = sectionAccents['hero'];
  let currentSectionId = '';
  let currentBackdrop = '';

  function updateChapter() {
    if (!dock) return;

    const bounds = sections.filter(Boolean).map(section => ({section, rect:section.getBoundingClientRect()}));
    let active = sections[0];
    const isAtBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 60;
    if (isAtBottom && sections.length > 0) {
      active = sections[sections.length - 1];
    } else {
      for (const {section, rect} of bounds) {
        if (rect.top < innerHeight * 0.45) {
          active = section;
        }
      }
    }

    if (active) {
      links.forEach(link => {
        if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });

      if (active.id !== currentSectionId) {
        currentSectionId = active.id;
        const config = sectionAccents[active.id] || defaultAccent;
        dock.style.setProperty('--glass-accent', config.accent);
        dock.style.setProperty('--glass-tint', config.tint);
        dock.style.setProperty('--glass-border', config.border);
        dock.style.setProperty('--glass-pill', config.pill);
        dock.style.setProperty('--glass-text', config.text);
        dock.style.setProperty('--glass-glow', config.glow);
      }
    }

    const dockY = dock.getBoundingClientRect().top;
    const behind = bounds.find(({rect}) => rect.top <= dockY && rect.bottom > dockY)?.section;
    const backdrop = ['about','contact'].includes(behind?.id) || document.body.classList.contains('theme-light') ? 'light' : 'dark';
    if (backdrop !== currentBackdrop) {
      currentBackdrop = backdrop;
      dock.setAttribute('data-backdrop', backdrop);
    }

    scheduled = false;
  }

  addEventListener('scroll', () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updateChapter);
    }
  }, { passive: true });
  addEventListener('resize', () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updateChapter);
    }
  }, { passive: true });
  updateChapter();
})();

(() => {
  const button = document.getElementById('copy-email');
  const status = document.getElementById('copy-email-status');
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('varmaudbhav03@gmail.com');
      status.textContent = 'Email address copied.';
    } catch {
      status.textContent = 'Could not copy automatically. Select the address above, or use the email link.';
    }
  });
})();

/* Drizzle preview: fixed fictional evidence, with no backend or AI requests. */
(() => {
  const views = [...document.querySelectorAll('[data-drizzle-view]')];
  views.forEach(button => button.addEventListener('click', () => {
    views.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    document.querySelectorAll('[data-drizzle-panel]').forEach(panel => { panel.hidden = panel.dataset.drizzlePanel !== button.dataset.drizzleView; });
  }));
})();
