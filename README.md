# Udbhav Varma — Technical Product Manager & Builder

A static portfolio built for GitHub Pages. The opening introduces product ownership and leads into Times Internet outcomes. Independent project stories, interactive previews, and the terminal provide deeper routes through the work.

## Local preview

From this directory:

```sh
python3 -m http.server 3105 --bind 127.0.0.1
```

Open `http://127.0.0.1:3105/`. No dependency installation or build step is required.

## Source map

- `index.html`: content, existing visual system, terminal, and original product interactions.
- `portfolio.css`: responsive presentation, mobile navigation, and product refinements and typography. Monospace is reserved for the terminal and command palette.
- `portfolio.js`: story copy for the four workbench products, 16 chapters, direct demo links, chapter navigation, email copy and mobile menu.
- `demos/`: the four workbench demos (`demos.js`, `demos.css`), their data, and `lab.css`, shared by the project pages.
- `is-this-legal/`: a copy of the `isthislegal` repository's page. Change it there, then copy `index.html`, `style.css`, `app.js`, `sample.js` and `core/` here.
- `language-tax/`: a world map of LLM token ratios per language and country, on seven tokenizers.
- `nano-llm/`: a transformer that runs in the browser, launched with more ceremony than it deserves.
- `privacy/`: what the site collects. Microsoft Clarity loads only after a visitor agrees.
- `good-enough/`, `judge/`, `insure-ai/`: redirects from retired projects.
- `tools/`, `tests/`: scripts that build the demo data and model weights, and the checks for them. See `tools/README.md`.
- `motion.js`: the shared event-driven reveal, tilt, and transition system. Respects reduced motion and cancels transient effects when the tab is hidden.
- `icon.svg`: vector browser icon.

Keep product links and professional claims aligned with the underlying projects. Demo panels illustrate behavior using fixed sample data; they do not contact those products, verify an identity, or create delivery permissions. The page uses Google Fonts and, with consent, Microsoft Clarity.

## Verification

Check the desktop and phone layouts, mobile menu, direct product anchors, command palette focus/closing, all four demos, and both project pages. Run `node --test tests/*.test.mjs`. Parse `portfolio.js` with `node --check portfolio.js`; the inline script in `index.html` should also pass Node's syntax check when extracted.

Source changes remain local until committed and published through the repository's existing GitHub Pages setup.

On 20 October 2026 all four public product URLs returned HTTP 200, including Delivery Delegate at `https://delivery-delegate.vercel.app/`. This verifies link availability, not full product functionality. Only Auxiliaire’s source repository was publicly reachable; the other three returned HTTP 404, so their source links are omitted. Delivery Delegate’s walkthrough remains a prototype with courier integration pending.

Copy follows problem → approach → result. Public summaries explain where language models, speech-to-text, or vision fit in a user workflow; provider names and implementation details belong in the optional product notes. Skills describe methods, while project outcomes must be supported by the implementation or existing evidence.

The introduction tells a personal story: notice friction or a possibility, make it tangible, and learn from actual use. Keep the opening broad enough to cover the full range of products. Technical methods and tools support the individual project stories rather than defining the person.

## Story and interaction design

The page follows introduction → professional evidence → independent projects → skills → principles → contact. The hero has one introduction, a portrait, and one primary action. Project stories and demos live in the project catalogue; the terminal is available in a disclosure below the workbench. Product articles and open-question cards return to the relevant chapter.

The workbench uses illustrative artifacts, not customer data. Its final chapters describe proposed validation and dependencies, not measured results. The result ledger uses the owner-supplied Times Internet metrics: 1M+ users, 2.5× ROAS improvement in three months, 95% lower LLM costs, and 90% less workflow turnaround time for 500+ internal users. The monthly revenue amount is intentionally omitted until an approved figure is provided. Avoid converting plans into achievement claims.

Interaction checks: open the terminal disclosure, step through all four chapters of each story, follow product links, expand result and career rows, and use the open-question links. Verify keyboard focus moves to the selected chapter. Check layouts at desktop and 390px width; reduced-motion preferences suppress transitions. Without JavaScript, the first story and complete product articles remain available. The copy-email action reports success only after the clipboard write succeeds; the email link remains available if it fails.

Presentation guidance: keep the contact section neutral and professional, with direct email and LinkedIn links. Avoid freelance service pitches, project-intake language, repeated taglines, or decorative technology chips. Preserve navigational controls and prototype/validation context that affect how the work is understood.

The workbench is the only project catalogue. Its four project summaries have direct demo entry points and accessible story-selection controls. Its Build step contains the selected interactive preview and product/source links; legacy product hashes select that preview. Skills and all six original principles have their own sections. Career controls use plain “View details” labels. Do not duplicate the name-and-title strapline around the page.

The responsive hero pairs a short introduction with a quiet portrait. Glass surfaces use readable fallback backgrounds; motion is finite and event-driven. Skills distinguish product prototyping from production engineering: the portfolio claims ownership of problem framing, tangible experiments, evaluation, and iteration. Principles retain their original meaning but are introduced through the moments that made each belief useful.


## October 2026 refresh validation

JavaScript syntax and internal anchors were checked. Browser checks covered desktop (1440px), phone (390px and 320px), all 16 story chapters, direct demo entry with focus management, keyboard disclosures, command-palette focus trapping, and responsive overflow. Four public product URLs and Auxiliaire’s public source link returned HTTP 200. Reduced-motion CSS and JavaScript follow the operating-system preference; there is no typewriter or pixel-mask animation.

## Hero simplification — 1 November 2026

The opening has a two-line headline, one short description and one action. The redundant rotating project cards, scope strip, secondary action and repeated role copy were removed from the hero. All four product demos remain in Selected projects. The terminal is collapsed by default beneath the workbench. `hero.css` holds the scoped introduction and terminal-disclosure layout.

## Drizzle featured project — 2 December 2026

Selected projects now opens with Drizzle, followed by Auxiliaire, Low Cortisol UX and Delivery Delegate. FunAuth has been removed from the catalogue, story chapters, preview and terminal listings. Drizzle is the initial story and supports the `#drizzle` deep link.

`drizzle/index.html` is a self-contained export of Drizzle's sample workspace, with fictional conversations and adjustable scenario assumptions. It runs locally in the visitor's browser without account access, Firebase or Groq calls. The connected MVP is a separate app; this static export does not offer live account creation or ingestion. Regenerate it from `../moonshots-journey-lab` with `node scripts/export-portfolio.mjs ../udbhavvarma.github.io/drizzle`.

Validation covered project order, internal anchors, JavaScript syntax, the embedded evidence tabs and the round trip from portfolio to sample workspace and back.

## Working demos and project pages, 25 December 2026

The catalogue has seven cards: Drizzle, Is this legal?, The language tax, Auxiliaire, Nano LLM, Delivery Delegate and Low Cortisol UX. Four open in the workbench. Is this legal?, The language tax and Nano LLM have their own pages. Card images are screenshots of the products.

Drizzle is the evals product. Its demo browses 150 graded sample chats, tests each check against a release limit and lets a visitor grade ten answers blind to measure the judge. Good Enough and Judge the Judge were folded into it. Can you insure an AI? was removed because it rested on simulated numbers.

Auxiliaire searches 42 decisions and shows their transcript lines, Low Cortisol UX loses and restores a form and fits a photo to an upload limit, and Delivery Delegate applies the prototype's pickup rules. Everything runs in the visitor's browser.

Technical projects use technical copy: LLMs, tokenizers and token ratios, not "AI". Nano LLM is the exception and speaks in the terminal's voice.
