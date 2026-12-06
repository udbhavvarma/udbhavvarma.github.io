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
    planned: ['Nominate a collector before dispatch.', 'Inside a delivery platform, the collector would get their own one-time code for this parcel. As a separate app it can’t work: the courier’s rule is the OTP.'],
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
        ['Busy is not the same as helpful.', 'A store adds an AI assistant. It answers hundreds of chats a week, but the founder can’t tell whether it helps customers or quietly makes things up. Tools built for AI engineers expect setup and vocabulary a founder doesn’t have.', 'The opening', 'Answer one question in plain English: is it helping?', 'A founder’s question', '“Is the bot worth keeping?”', [['What they have', 'Chat logs in a CSV export']]],
        ['Yes-or-no checks, with proof', 'Instead of a score, Drizzle writes yes-or-no checks from the store’s own chats, like “Did it confirm the pincode before promising a date?”. Every failure points to the message behind it, and the owner can spot-check the AI’s calls.', 'The tradeoff', 'A random 50 conversations, not all of them: enough to find patterns, cheap enough to run for free.', 'A product decision', 'No finding without the message behind it.', [['Written by AI', 'Checks from your own chats'], ['Confirmed by you', 'Edit the checks, spot-check the calls']]],
        ['From chat export to report card.', 'Drop in a CSV, JSON, a Langfuse export or pasted text. Drizzle works out the layout, removes emails and phone numbers in the browser, checks the conversations and ranks what to fix first. Sample stores show a full report without uploading anything.', 'Built', 'Runs on a free AI allowance, with backup models when one runs out.', 'A report card', 'Top fix: stop promising delivery dates.', [['Headline', 'How many customers it fully helped'], ['Each fix', 'The pattern, real examples, what to change']]],
        ['Does a report change what an owner does?', 'The next test is with real store owners: can they read a report in five minutes, agree with its calls, and change one thing about their assistant? Spot-check agreement shows how far to trust the numbers.', 'Next test · not a reported result', 'Measure spot-check agreement and whether owners act on the top fix.', 'A validation plan', 'Useful means someone changed the bot.', [['Watch', 'Spot-check agreement'], ['Measure next', 'Fixes shipped after a report']]],
      ],
    },
    'auxiliaire': {
      name: 'Auxiliaire', chapters: [
        ['Decided in a meeting, forgotten by Friday', 'In a fast-moving team, decisions get made and quietly remade in meetings. Weeks later nobody remembers why something was built that way, what was rejected, or what it assumed.', 'The opening', 'Make “why did we decide this?” answerable.', 'Three weeks later', '“Why did we drop the free trial?”', [['Where the answer is', 'Somewhere in six meeting transcripts']]],
        ['Decisions, not summaries.', 'A summary flattens a meeting. Auxiliaire pulls out each decision with its reason, what was rejected and the exact line it came from, and a person confirms it before it is saved.', 'The tradeoff', 'One review step, so the log never holds something nobody agreed to.', 'A product decision', 'Every answer cites the meeting line.', [['Extracted', 'Decision · why · rejected · owner'], ['Confirmed', 'Nothing saved without a yes']]],
        ['Ask why, get the line.', 'Paste or upload a transcript. Auxiliaire extracts the decisions, flags when a new meeting changes or reverses an old one, and answers “why did we…?” with citations. If it can’t find a source, it says so.', 'Building now', 'A live demo on a sample team, with one planted reversal.', 'A cited answer', 'Later changed in week 4.', [['Answer', 'Plain English, with sources'], ['Proof', 'The decision and the meeting line']]],
        ['Do teams trust the answer?', 'The test is whether a team asks it real questions and finds the cited lines convincing, and whether reversal flags catch changes people missed.', 'Next test · not a reported result', 'Measure answers with a valid source and reversal flags people confirm.', 'A validation plan', 'An answer without a source is a guess.', [['Check', 'Citations that hold up'], ['Watch', 'Reversals people confirm']]],
      ],
    },
    'low-cortisol': {
      name: 'Low Cortisol UX', chapters: [
        ['The form disappears, the work was real', 'A portal times out halfway through a form. The person returns to an empty screen and has to repeat the same work.', 'The opening', 'A session ending should not mean effort disappearing.', 'An interrupted form', 'Session expired.', [['Already done', 'Details entered. Documents prepared.'], ['What remains', 'Start again.']]],
        ['Improve the layer people already use.', 'I cannot redesign every portal. I can build a browser companion that preserves progress and helps people prepare what the portal needs.', 'The tradeoff', 'Portal-specific adapters need care as the underlying pages change.', 'A product decision', 'Work around the friction.', [['Keep', 'The existing portal'], ['Add', 'Local recovery + autofill + document tools']]],
        ['Leave a way back in.', 'The extension combines a local vault, portal adapters, and form assistance. Separate document tools help prepare uploads before submission.', 'Built today', 'Data stays in the browser. Passwords are excluded from saved drafts.', 'A recovery path', 'Resume the form.', [['Restore', 'Previously saved fields'], ['Prepare', 'Resize a document for upload']]],
        ['Recovery has to survive reality.', 'I’d test timeouts, changed fields, and interrupted saves across supported portals. A reassuring message is only useful if the right data comes back.', 'Next test · not a reported result', 'Can people resume accurately after an interruption?', 'A reliability checklist', 'What came back?', [['Check', 'Correct values · correct fields'], ['Watch', 'Portal changes · save failures']]],
      ],
    },
    'delivery-delegate': {
      name: 'Delivery Delegate', chapters: [
        ['Everyone is ready except the OTP', 'The rider is at the door and someone is home to collect. But the OTP went to the person who ordered, who is in a meeting or asleep in another time zone, so the handoff stalls.', 'The opening', 'The code is on the wrong phone.', 'At the doorstep', 'The parcel has to wait.', [['Rider', 'At the door'], ['Collector', 'Ready'], ['OTP recipient', 'Unavailable']]],
        ['Then I asked who decides.', 'I built an app for nominating a collector in advance: roles, invites, revocation, an audit log. Then the obvious question: who decides whether the rider hands it over? The courier does, and the courier’s rule is the OTP.', 'Where it stopped', 'Without the platform accepting a second check, an approved collector still can’t get the parcel.', 'The lesson', 'Find who controls the decision before you build.', [['Built', 'Roles, invites, revocation, audit log'], ['Missing', 'A yes from the courier']]],
        ['What I’d build inside a platform.', 'A small feature on the order-tracking page: “Someone else collecting?” The collector gets their own one-time code for that parcel, the rider sees who approved them, and nominations close once the parcel is out for delivery.', 'The proposal', 'Same security check. A different person allowed to pass it.', 'A feature spec', 'Someone else collecting?', [['Collector', 'Own one-time code, that day only'], ['Guardrail', 'High-value items still need the original code']]],
        ['How I’d know it works.', 'An opt-in pilot in one city for four weeks: first-attempt delivery rate, time at the door and support contacts, with wrong-person handovers as the guardrail that stops the feature if they rise.', 'Pilot plan · no measured result', 'I don’t have these numbers. That’s the point of the pilot.', 'A pilot plan', 'Faster handovers, no extra fraud.', [['Measure', 'First-attempt delivery · time at door'], ['Guardrail', 'Wrong-person handovers must not rise']]],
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
    for (const [id, value] of Object.entries({ 'story-title': title.replace(/\.$/, ''), 'story-description': description, 'story-note-label': noteLabel, 'story-note': note, 'artifact-label': artifactLabel })) document.getElementById(id).textContent = value;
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
