# Portfolio and project design cleanup

Date: 5 December 2026, Asia/Kolkata

## Request and working order

Remove the generic AI-generated design and writing patterns identified in the user's screenshot, plus similar patterns found in the source. Document the work before implementation, start with the portfolio, and then clean up its constituent projects.

No presentation changes have been made at the time this brief is created. The portfolio has been inspected in Chrome and its source has been inventoried.

1. Portfolio: `udbhavvarma.github.io`, including the Delivery Delegate case study and embedded project previews.
2. Auxiliaire: the existing `pm-os` repository, as the user clarified. Preserve its existing uncommitted implementation work. Also update the newer `auxiliaire` implementation's presentation so the two versions do not retain conflicting design conventions.
3. Drizzle: `drizzle`; check the older `moonshots-journey-lab` interface because it may still supply the published site/export.
4. Low Cortisol UX: `lowcortisolux`, including the extension interface where applicable.
5. Delivery Delegate: `delivery-delegate-prototype`, including the standalone walkthrough.
6. FunAuth: `funauth`, retained as a constituent side project even though the current portfolio no longer features it.

The portfolio's current project catalogue determines the main scope. Unrelated portfolios, job-application tools, archived coursework and other people's sites are excluded.

## Design rules

| Pattern | Change | Preserve when useful |
| --- | --- | --- |
| Decorative tags and pills | Remove technology chips, novelty badges and pill-shaped containers | Selection controls, informative status text and accessible focus states |
| Excessive italics and display serifs | Use a consistent, readable sans-serif hierarchy; remove decorative italic headline fragments | Quoted source material, clearly distinguished by layout |
| Negative kerning | Use normal letter spacing | Natural spacing in the selected font |
| Over-detailed UI and diagrams | Remove fake terminal chrome, decorative artifacts and repeated mini-panels | Actual interactive previews, charts, evidence and product controls |
| Repeated dividers and bordered containers | Use spacing and alignment for grouping; reserve rules for meaningful boundaries | Inputs, tables, dialogs and error/evidence boundaries |
| Too many color shades and opacity layers | Use opaque backgrounds, readable text and one restrained accent | Accessible pass/fail, warning and focus colors |
| Code breadcrumbs, section numbers and eyebrows | Remove decorative paths, leading zeroes and redundant labels | Real navigation, source line references and ordered instructions |
| Dithering and ASCII artwork | Remove decorative noise, grids, fake code and terminal artwork | Real code only where a product explicitly needs it |
| Squircles and excessive rounding | Use modest, consistent corner radii | Circular avatars and controls whose shape conveys function |
| Excessive monospace | Use the body typeface for normal interface text | Actual code, machine-readable identifiers or a necessary technical value |
| All-caps subtitles | Use sentence case and clear font sizing | Acronyms and quoted source text |
| Gradient backgrounds, glows and glass effects | Replace with plain surfaces; remove spotlight/parallax/shimmer decoration | Functional overlays and actual chart data |
| Periods in headings | Remove sentence-ending periods from headings and interface titles | Paragraph punctuation, decimal numbers and source quotations |
| Verbose and redundant writing | Replace slogans, repeated promises and filler with specific descriptions | Verified results, constraints, prototype context and honest limitations |

These are practical editing rules rather than a ban on every border, rounded control or colored state. Each retained treatment must help someone understand or use the page.

## Portfolio changes planned

- Replace the oversized slogan and italic second headline with a factual introduction.
- Keep the portrait and verified professional outcomes; shorten repeated explanations.
- Replace the floating glass navigation with ordinary, readable navigation.
- Remove the novelty terminal, fake command paths, decorative glows, background noise and pointer effects.
- Keep project selection, working previews, direct links, keyboard operation and deep links.
- Remove duplicate project promises and decorative numbered story steps.
- Simplify skills, principles and contact headings; retain the meaning and useful details.
- Update the Delivery Delegate case study to use the same readable typography and simpler surfaces.

## Project changes planned

- Inspect each app's actual layout and components before editing.
- Simplify shared CSS and font configuration first, then fix component-specific decorations and copy.
- Preserve auth, forms, state transitions, report evidence, transcript citations, error handling, resizing and download behavior.
- Respect existing repository identity and links. Do not create repositories, migrate Auxiliaire, change secrets, alter backend storage or expand the feature scope as part of this cleanup.
- Preserve unrelated working-tree changes. Record touched files per repository.

## Verification

- Portfolio: JavaScript syntax, HTML structure, internal anchors, project tabs, career disclosures, source links and direct project hashes.
- Browser inspection at a normal desktop width and a narrow phone width where the available browser controls permit it. Report visual checks that could not be completed.
- Check the long-form case study, project previews, keyboard focus and reduced-motion behavior.
- Projects: run relevant existing tests and production builds. Do not add tests that merely assert stylesheet text or reproduce the implementation.
- Compare any failing tests with the known baseline: Drizzle has one sample-artifact failure and Auxiliaire has three sample-artifact failures, previously blocked by the free Groq allowance. This design cleanup does not silently disable them.
- Inspect the final diff for accidental content loss, broken controls, exposed secrets and changes outside the agreed scope.

## Publishing and completion

Implementation and verification happen locally first. A production-site change is only claimed after the corresponding deployment has been performed and checked. Commit, push and deployment outcomes will be recorded explicitly; a local preview is not described as a published update.

## Work log

| Project | Status | Changes and evidence |
| --- | --- | --- |
| Portfolio | Audited; implementation next | Chrome inspection confirmed italic slogan, neon accents, floating pill navigation, repeated project descriptions and decorative story labels. No presentation edits yet. |
| Portfolio case study | Audited | Serif headings, italic captions and nested bordered walkthrough cards identified. |
| Auxiliaire / PMOS | Source inventoried | Existing `pm-os/AGENTS.md` read. Existing uncommitted work recorded and will be preserved. |
| New Auxiliaire implementation | Pending audit | Included for presentation consistency; does not replace PMOS. |
| Drizzle | Source audited | Display-serif font configuration, pill buttons and repeated separators identified. |
| Older Drizzle implementation | Pending audit | Verify whether the published interface still uses this source. |
| Low Cortisol UX | Pending audit | Preserve pre-existing changes to `src/main.jsx` and package files. |
| Delivery Delegate | Pending audit | Preserve pre-existing layout, package and documentation changes. |
| FunAuth | Pending audit | Preserve pre-existing changes to `src/main.js` and package files. |

## Reversal — 5 December 2026

The user rejected the portfolio overhaul because it removed the site’s personality and requested that it be undone before any side-project changes. All portfolio presentation and README changes were restored to their original committed versions, including the original navigation, typography, effects, scripts and case study. The added `previews.js` was removed. No side-project source changes were made for this cleanup. This document remains as a record of the proposed work and its reversal; the plan above is no longer active.
