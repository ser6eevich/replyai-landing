# Design QA — ReplyAI hero

- source visual truth: `/var/folders/x_/b57z3yn542q575h2z12mpt280000gn/T/codex-clipboard-13746a5f-5765-4c79-98f4-11ae03cfee1f.png`
- earlier composition reference: `/Users/ser6eevich/Downloads/ChatGPT Image 15 авг. 2026 г., 14_28_47.png`
- lighting reference: `/var/folders/x_/b57z3yn542q575h2z12mpt280000gn/T/codex-clipboard-1c618979-a5ff-40e1-a55b-257023b702a5.png`
- implementation URL: `http://127.0.0.1:5175/`
- implementation screenshot: `/tmp/replyai-hero-orbits-final.png`
- full-view comparison: `/tmp/replyai-orbits-reference-comparison.png`
- focused comparison: `/tmp/replyai-orbits-focused-comparison.png`
- latest before/after comparison: `/tmp/replyai-compact-before-after.png`
- focused lighting comparison: `/tmp/replyai-lighting-comparison.png`
- state: light theme, hero idle state, mobile menu closed

## Capture normalization

- Source composition image: 1672 × 941 px, normalized to 1280 × 720 px for comparison.
- Desktop implementation: 1280 × 720 CSS px, device pixel ratio 1, screenshot 1280 × 720 px.
- Tablet implementation: 768 × 900 CSS px, device pixel ratio 1, screenshot `/tmp/replyai-hero-tablet-pass2.png`.
- Mobile implementation: 390 × 844 CSS px, device pixel ratio 1, screenshot `/tmp/replyai-hero-mobile-pass2.png`.
- Lighting reference: 1636 × 1434 px. A centered square region was normalized to 500 × 500 px and compared with a 500 × 500 px crop of the implementation.

## Full-view comparison evidence

The normalized side-by-side comparison confirms the same first-screen signal as the source: a white atmospheric field, an elliptical automation flow, integration nodes across the upper arc, messages on the left, processed outcomes on the right, and compact operational metrics near the lower edge. The user-requested header occupies an additional 80 px but preserves the density and central focal area. The 3D mascot replaces the deliberately empty center of the source and remains clearly dominant without obscuring the flow cards.

Following the latest user correction, the desktop visualization is intentionally narrower than the original reference: it uses 66% of the viewport up to a 940 px maximum. At 1280 px this preserves about 218 px on each side; at 1680 px it preserves about 370 px on each side for future text columns.

The latest full-view comparison uses the newly supplied G5-style landing reference. Its complete headline and analytics columns are outside the current implementation scope; the comparison target for this pass is its calm near-white field, central mascot, orbit-linked message/result cards, and restrained ambient motion. The implementation retains the intentionally compact upper-center cluster so future copy can occupy the reserved page area.

## Focused region comparison evidence

The focused bot comparison confirms that the revised body stays white, the side shading is broad and gradual, and the contact shadow dissolves directly beneath the mascot. Compared with the supplied lighting screenshot, the implementation removes the sharp gray side bands and reduces the rectangular face-screen reflections to soft low-intensity highlights. No transparency halos, mesh distortion, texture stretching, or hard long shadow is visible.

The latest `760 × 500` focused comparison places the normalized reference flow and implementation flow side by side. It confirms the same incoming-message → bot → processed-result reading direction, white floating cards, thin orbital paths, and compact integration nodes. The implementation intentionally translates the reference's orange-only line language into ReplyAI orange for incoming paths and blue for outgoing paths.

## Required fidelity surfaces

- Fonts and typography: Inter is loaded locally at 400/500/600; JetBrains Mono 600 is used for timestamps and technical labels. Card hierarchy, truncation, line height, and optical weight were checked at desktop, tablet, and mobile widths.
- Spacing and layout rhythm: 16 px card radii, subtle 1 px borders, restrained elevation, consistent card padding, and orbit/card spacing follow the source. Desktop, tablet, and mobile captures show no remaining collisions or viewport overflow.
- Colors and visual tokens: the implementation uses the supplied white, orange `#F76A1C`, blue `#2044F4`, neutral text, and border tokens. Warm/cool background atmosphere is limited to the reference-supported corners and does not compete with content.
- Image quality and asset fidelity: the supplied GLB remains the central asset. A low-contrast 1K studio HDRI is used only for reflections; direct lighting remains controlled by broad key/fill sources. Font Awesome provides consistent real icons instead of handcrafted SVG or CSS illustrations.
- Copy and content: Russian message, qualification, booking, response-time, and automation-status copy forms a coherent end-to-end automation scenario. Header labels are intentional placeholders for the future landing-page sections.

## Comparison history

### Iteration 1 — desktop lighting

- Earlier finding: **P1 — white body rendered too gray** in `/tmp/replyai-hero-desktop-pass1.png`; the body lost the intended premium white-product appearance.
- Earlier finding: **P2 — face highlights remained too distinct**; two front area lights produced more visible rectangular hotspots than the lighting brief allowed.
- Fixes made: removed the body base-color map from the runtime material, disabled the GLB's incorrect diffuse-as-normal assignment, raised neutral hemisphere fill, enlarged and softened the key/fill sources, reduced their intensity, and reduced face-screen environment/normal response.
- Post-fix evidence: `/tmp/replyai-hero-desktop-pass2.png` and `/tmp/replyai-lighting-comparison.png` show a white body, softer form shading, and restrained reflections.

### Iteration 2 — mobile content width

- Earlier finding: **P2 — “Ответ отправлен” truncated** in `/tmp/replyai-hero-mobile-pass1.png`.
- Fix made: increased compact result-card width while retaining 16 px viewport gutters.
- Post-fix evidence: `/tmp/replyai-hero-mobile-pass2.png` shows the full label, check state, timestamp, and icon without collision.

### Iteration 3 — tablet overlap

- Earlier finding: **P2 — message and result cards covered the bot's face/body** in `/tmp/replyai-hero-tablet.png`.
- Fixes made: moved the reduced tablet flow below the mascot, introduced the compact layout at 1080 px, and increased the tablet camera distance.
- Post-fix evidence: `/tmp/replyai-hero-tablet-pass2.png` shows both cards clear of the bot with the orbit still visible.

### Iteration 4 — white body and compact desktop module

- Earlier finding: **P1 — the bot still read as gray rather than white** in `/tmp/replyai-hero-desktop-final.png`, despite the corrected normal map and soft lighting.
- Earlier finding: **P2 — the automation visualization occupied too much horizontal space** to support the planned text columns on both sides.
- Fixes made: increased only the white body material's controlled emissive contribution while keeping ACES tone mapping and rough form shading; moved the desktop camera back; reduced the orbit to 90%; constrained the desktop flow to `min(940px, 66vw)`; and proportionally reduced cards, metrics, status pills, and integration nodes. Tablet and mobile retain their dedicated full-width layouts.
- Post-fix evidence: `/tmp/replyai-compact-before-after.png` shows a visibly whiter body and the reduced system footprint; `/tmp/replyai-hero-compact-mobile.png` confirms that the mobile hierarchy remains intact.

### Iteration 5 — animated brand gradient

- Request: replace the static hero atmosphere with a slow animated gradient based on the approved ReplyAI palette.
- Fixes made: added a `-45deg` six-stop gradient built from white plus restrained orange `#F76A1C` and blue `#2044F4` mixes; animated its `400% 400%` field over 15 seconds; retained the central white radial veil so the bot and workflow remain legible; and disabled the motion under `prefers-reduced-motion`.
- Verification: computed browser styles report `hero-gradient`, `15s`, `ease-in-out`, and `400% 400%`; the background position changed during the live check, and the clean browser session contains no errors or warnings.

### Iteration 6 — stronger material definition and compact interactive cluster

- Earlier finding: **P1 — the white shell remained too flat and gray**, leaving the inset chest control nearly invisible and removing the expected product-render highlights.
- Earlier finding: **P2 — the center cluster still reserved too much of the first viewport** for the planned surrounding hero copy.
- Fixes made: reduced flat ambient/emissive contribution, increased controlled key/fill/rim reflection, added a small broad detail source for the chest control, and raised environment response without reintroducing hard shadows. The desktop flow now occupies roughly `696 × 474 px` at 1280 px and sits at the upper center. The gradient uses materially stronger orange/blue mixes and no longer has an opaque white center.
- Interaction: all surrounding cards, badges, metrics, and channel nodes remain separate semantic HTML elements. On fine pointers, nearby elements repel up to 22 px with a smooth return; reduced-motion and touch layouts keep the composition stable.
- Verification: the 1280 px browser measurement leaves about 292 px on each side of the cluster. Pointer movement produced the expected translated/rotated card transform while the raycast bot hover remained active. At 390 px, visible elements stay within the viewport and document width remains exactly 390 px.

### Iteration 7 — reference-led static field and animated signal paths

- Earlier finding: **P1 — the saturated moving gradient conflicted with the supplied calm landing reference** and created too much atmosphere behind the product UI.
- Earlier finding: **P2 — card repulsion recalculated from already transformed bounds**, creating a visible feedback jitter and excessive 22 px movement.
- Earlier finding: **P2 — the flow connections were too sparse** to communicate three incoming and three outgoing automation steps.
- Fixes made: replaced the animated gradient with a solid cool-white `#FAFBFE` field; added two subtle concentric Three.js orbits; added six dashed connector curves using orange for incoming and blue for outgoing states; and placed animated signal dots on each path. Card interaction now uses cached neutral centers, an 8 px maximum target, and frame-damped interpolation instead of transition-driven recalculation.
- Post-fix evidence: `/tmp/replyai-orbits-reference-comparison.png` and `/tmp/replyai-orbits-focused-comparison.png` show the new source-aligned field and connection structure. The interaction sample progressed from `0 px` to `-1.40 px` after 80 ms and `-5.73 px` after 730 ms, confirming gradual rather than snapping movement.
- Responsive evidence: at 390 × 844 px the page has no horizontal overflow, the simplified seven-element mobile hierarchy remains visible, and all nonessential orbital animation is removed below the compact breakpoint.

## Interaction and accessibility checks

- Cursor movement changes the desktop bot/eye pose and returns through damping.
- Pointer/tap click triggers a single non-stacking jump.
- Enter triggers the same jump from the keyboard-focusable canvas.
- Mobile menu opens from its labeled button, exposes navigation, and closes with Escape or link selection.
- Focus-visible styling, reduced-motion behavior, semantic navigation labels, touch targets, and a screen-reader hero heading are present.
- Final clean browser session: no console errors or warnings.
- Production build: passed with Vite.

## Findings

No actionable P0, P1, or P2 findings remain.

## Follow-up polish

- **P3:** Replace the red envelope with the official multicolor Gmail asset later if the final integration brand set requires exact trademark artwork.

## Implementation checklist

- [x] Preserve the source's automation-flow composition.
- [x] Center the supplied interactive 3D bot.
- [x] Add a functional responsive header and mobile menu.
- [x] Correct the material/lighting artifact and use soft studio reflections.
- [x] Verify desktop, tablet, mobile, pointer, tap, and keyboard behavior.

final result: passed
