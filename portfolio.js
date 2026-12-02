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
    waiting: ['Rider waiting. Collector ready.', 'The OTP went to someone who cannot respond. The parcel cannot be handed over yet.'],
    planned: ['Arrange collection before arrival.', 'Choose a trusted collector in advance. Completing an OTP-free handoff still requires a courier-approved verification route; that integration is pending.'],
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
        ['The conversation ends. The question remains.', 'An AI assistant can keep a conversation going without helping someone finish a booking or purchase. A conversion dashboard shows the drop-off, but not the exchange behind it.', 'The opening', 'Connect what people said with what happened next.', 'A stalled booking', 'A table offered. A booking never made.', [['The gap', 'Which conversation deserves a closer look?']]],
        ['Keep evidence separate from explanation.', 'I connected recorded milestones to conversation transcripts. Errors and delays are observable signals; an AI evaluation suggests what to investigate, without claiming to know why someone left.', 'The tradeoff', 'Useful hypotheses still need a human review and a real experiment.', 'A product decision', 'Start with the exchange, not a verdict.', [['Recorded', 'Events, tool errors and response times'], ['Suggested', 'Possible friction, linked to a message']]],
        ['From drop-off to the exact exchange.', 'The MVP includes project setup, conversation imports, a conversion funnel and message-level AI evaluations. A separate Scenario Lab lets people explore fictional journeys and adjustable recovery assumptions.', 'Built today · early MVP', 'This public workspace uses sample data. Connected accounts require the separate app.', 'An investigation workspace', 'Open the conversation behind the number.', [['Inspect', 'A funnel, the affected sessions and their messages'], ['Explore', 'Scenario assumptions, clearly labelled as fictional']]],
        ['Does the finding change what a team does?', 'The next test is whether a product team can find a useful issue in its own conversations, trace it to evidence and choose a change worth testing.', 'Next test · not a reported result', 'Measure investigation time and finding usefulness before claiming conversion impact.', 'A validation plan', 'An insight is useful when it guides a test.', [['Review', 'Supported findings and false positives'], ['Measure next', 'Time to a useful investigation']]],
      ],
    },
    'auxiliaire': {
      name: 'Auxiliaire', chapters: [
        ['The meeting ends. The context scatters.', 'A decision lives in a conversation, its follow-up in a task list. Later, the reason behind it is hard to recover.', 'The opening', 'Keep the reason attached to the next step.', 'Meeting notes', '“Let’s go with the second option.”', [['The missing piece', 'What did we decide—and why?']]],
        ['A summary is not a decision.', 'I chose to preserve the original capture and suggest structured actions beside it. A person reviews what should become part of the product’s memory.', 'The tradeoff', 'An extra review step buys a chance to catch a wrong interpretation.', 'A product decision', 'Suggest. Link. Let a person decide.', [['Preserve', 'Original words + source'], ['Propose', 'An action, not an automatic commitment']]],
        ['Give the next step a memory.', 'Speech-to-text and LLM extraction turn a capture into reviewable suggestions. Accepted actions stay linked to their source.', 'Built today', 'Capture → suggestion → review → linked action.', 'A reviewable suggestion', 'Send the pricing brief.', [['Source', 'The original meeting capture'], ['Review', 'Edit or accept before saving']]],
        ['Useful extraction needs a better test.', 'I’d measure whether suggested actions are accepted, edited, or rejected, then use evaluation cases and traces to investigate the failures.', 'Next test · not a reported result', 'Does the suggestion preserve intent, not just sound plausible?', 'An evaluation plan', 'Right words. Right next step?', [['Inspect', 'Missing context · wrong action · duplicate'], ['Compare', 'Suggestion quality before and after a change']]],
      ],
    },
    'low-cortisol': {
      name: 'Low Cortisol UX', chapters: [
        ['The form disappears. The work was real.', 'A portal times out halfway through a form. The person returns to an empty screen and has to repeat the same work.', 'The opening', 'A session ending should not mean effort disappearing.', 'An interrupted form', 'Session expired.', [['Already done', 'Details entered. Documents prepared.'], ['What remains', 'Start again.']]],
        ['Improve the layer people already use.', 'I cannot redesign every portal. I can build a browser companion that preserves progress and helps people prepare what the portal needs.', 'The tradeoff', 'Portal-specific adapters need care as the underlying pages change.', 'A product decision', 'Work around the friction.', [['Keep', 'The existing portal'], ['Add', 'Local recovery + autofill + document tools']]],
        ['Leave a way back in.', 'The extension combines a local vault, portal adapters, and form assistance. Separate document tools help prepare uploads before submission.', 'Built today', 'Data stays in the browser. Passwords are excluded from saved drafts.', 'A recovery path', 'Resume the form.', [['Restore', 'Previously saved fields'], ['Prepare', 'Resize a document for upload']]],
        ['Recovery has to survive reality.', 'I’d test timeouts, changed fields, and interrupted saves across supported portals. A reassuring message is only useful if the right data comes back.', 'Next test · not a reported result', 'Can people resume accurately after an interruption?', 'A reliability checklist', 'What came back?', [['Check', 'Correct values · correct fields'], ['Watch', 'Portal changes · save failures']]],
      ],
    },
    'delivery-delegate': {
      name: 'Delivery Delegate', chapters: [
        ['Everyone is ready. Except the OTP.', 'The rider is at the door. Someone is home to collect. But the OTP has gone to a person who cannot respond, so the handoff stalls.', 'The opening', 'The bottleneck is availability at the moment of collection.', 'At the doorstep', 'The parcel has to wait.', [['Rider', 'At the door'], ['Collector', 'Ready'], ['OTP recipient', 'Unavailable']]],
        ['Move coordination before the doorstep.', 'I built around arranging a trusted collector in advance. But a collector’s confirmation and a courier’s verification are two different requirements.', 'The dependency', 'A useful alternative needs a courier-supported verification route.', 'A product decision', 'Plan earlier. Verify properly.', [['Coordinate', 'Who will collect?'], ['Resolve with courier', 'How can that person complete verification?']]],
        ['Make the handoff plan tangible.', 'The prototype supports advance delegation, collector confirmation, and a simulated pickup. It makes the coordination flow testable before courier integration.', 'Built today', 'A prototype and sandbox handoff—not an OTP bypass.', 'The prototype flow', 'A collector is confirmed.', [['Available', 'Invite → confirm → simulate pickup'], ['Still required', 'Courier-approved verification']]],
        ['The next step is outside the UI.', 'A courier partner needs to validate an alternate collection route. Only then would I test whether planning ahead reduces waiting and repeat delivery attempts.', 'Integration pending · no measured delivery result', 'A polished screen cannot remove an operational dependency.', 'The next dependency', 'Bring the courier into the loop.', [['Validate first', 'Supported verification route'], ['Measure later', 'Handoff wait · completion · repeat attempts']]],
      ],
    },
  };
  const labels = ['The loose end', 'The decision', 'The build', 'The next question'];
  const root = document.querySelector('.story-workbench');
  if (!root) return;
  const scene = root.querySelector('.story-scene');
  const choices = [...root.querySelectorAll('[data-story]')];
  const steps = [...root.querySelectorAll('[data-story-step]')];
  const prev = document.getElementById('story-prev');
  const next = document.getElementById('story-next');
  let product = 'drizzle';
  let chapter = 0;
  function render(syncLocation = false) {
    const story = stories[product];
    if (syncLocation) history.replaceState(null, '', chapter === 2 ? `#${product}` : '#about');
    const [title, description, noteLabel, note, artifactLabel, quote, rows] = story.chapters[chapter];
    for (const [id, value] of Object.entries({ 'story-title': title, 'story-description': description, 'story-note-label': noteLabel, 'story-note': note, 'artifact-label': artifactLabel })) document.getElementById(id).textContent = value;
    document.getElementById('story-note-label').hidden = chapter !== 3;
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
    document.getElementById('active-project-name').textContent = story.name;
    root.querySelectorAll('[data-project-card]').forEach(card => card.classList.toggle('is-selected', card.dataset.projectCard === product));
    root.style.setProperty('--story-stage', chapter);
    root.style.setProperty('--story-column', chapter % 2);
    root.style.setProperty('--story-row', Math.floor(chapter / 2));
    root.dispatchEvent(new CustomEvent('portfolio:story-change', { detail: { product, chapter } }));
    choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.story === product)));
    steps.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.storyStep) === chapter)));
    prev.disabled = chapter === 0; next.disabled = chapter === 3;
    next.textContent = chapter === 3 ? 'End of story ✓' : `${labels[chapter + 1]} →`;
  }
  document.getElementById('story-product-link').addEventListener('click', () => { chapter = 2; render(true); steps[2].focus({preventScroll:true}); });
  choices.forEach(button => button.addEventListener('click', () => { product = button.dataset.story; chapter = 0; render(true); steps[0].focus({preventScroll:true}); document.getElementById('decision-board').scrollIntoView({block:'start', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}); }));
  steps.forEach(button => button.addEventListener('click', () => { chapter = Number(button.dataset.storyStep); render(true); }));
  prev.addEventListener('click', () => { if (chapter > 0) { chapter--; render(true); } });
  next.addEventListener('click', () => { if (chapter < 3) { chapter++; render(true); } });
  document.querySelectorAll('[data-open-story]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    product = link.dataset.openStory; chapter = Number(link.dataset.openStep || 1); render();
    const hash = chapter === 2 ? `#${product}` : '#about';
    if (location.hash !== hash) history.pushState(null, '', hash);
    document.getElementById('decision-board').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    steps[chapter].focus({ preventScroll: true });
  }));
  function openProductHash() {
    const key = location.hash.slice(1);
    if (!stories[key]) return;
    product = key; chapter = 2; render();
    requestAnimationFrame(() => document.getElementById('decision-board').scrollIntoView({block:'start',behavior:'instant'}));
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
