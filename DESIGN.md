# Joshua Medina Portfolio — Design System

## Direction

The opening follows a cinematography portfolio spread. A drawn JM monogram anchors the navigation. A compact masthead groups name, role, availability and direct actions for the reel and CV. The uninterrupted frame is the main project link. Its caption and five shot selectors sit on the same baseline below the picture. On phones the selectors run across their own row.

## Typography

Joshua’s Roboto Regular, Medium, Bold and Italic use local WOFF2 with TTF fallback, `font-display: swap` and a Regular preload. The homepage name is the single H1. Pair Medium with Italic for the surname and the second phrase of a two-part heading. Keep the role and technical data upright. Lighting TD, Compositor and Technical Artist sit below it in smaller type. Pipeline TD appears in About and the footer. Body text is generally 16px. Consolas / Courier New is reserved for code, measured data and keyboard hints.

## Tokens

Defined in css/site-system.css:

- Canvas #121211; surface #1c1c1a; active #2e2c27.
- Text #f6f3ec; secondary #c4c0b7; muted #aaa69c.
- Hairlines rgba(248,242,232,.13); focus #f2d3a6.
- Gold #f1b878 for links, selection and copy confirmation.
- Motion uses existing short ease-out curves, with reduced-motion alternatives.

Neutral surfaces do not alter the render. No CSS brightness/saturation/contrast, gradient tint or regrade on project imagery. Matte control backgrounds preserve readability without dimming the entire picture.

## Composition

- Shots / Unreal / Technical art / Showreel / About / CV / Contact. Unreal links directly to Broken Horizons. Contact stays on the current page. Static links work without JavaScript.
- Venator opens the five-shot gallery. Its caption links the entire panel to the case. On wide screens the final Zelda frame sits alongside its clay pass to keep the hands and blade in view.
- Play showreel starts the 63-second Lighting TD film in a native player. Four timecodes seek directly to the shots. The arrow beside each opens its project. The player has a local poster, theater view, retry and a direct link to the MP4. The earlier Vimeo reel remains available as an archive link.
- Five lighting and compositing projects lead into four technical projects. More work uses a native disclosure for the other six studies.
- Featured visual studies use a varied grid and one line of contribution. Technical studies pair a real screenshot with the problem solved and relevant tools. Case study imagery keeps its proportions; cover panels may use deliberate framing while the original remains accessible.
- Case studies put a short contribution and the finished image before toolkit, production context and section navigation. Cinematography preserves its reel-first entrance. Technical case studies lead with real visual evidence, a plain production problem and visible authorship; detailed implementation and workflows use native disclosures.
- About pairs a still from the live-action reel with the link between cinematography, CG craft and tool building. Detailed tools are optional disclosure content, avoiding three repeated skills presentations.
- Contact has a visible selectable address, separate Email me / Copy email actions and professional profile links. All project footers repeat the same four-part identity.

## Interaction and accessibility

- Click-to-load Vimeo keeps one player per location, a connecting state, handshake/error fallback and no automatic playback on arrival.
- Click, tap, swipe or use the keyboard to change the featured shot. The caption, five-position indicator and project link follow the selection. Only load the other full-size frames when requested. Reduced motion removes the fade.
- The homepage compares warm key, key plus fill and final composite from Zelda frame 72. Keep the range input usable with the keyboard and show the reference images inside a disclosure without JavaScript. Each case study retains its own controls for the corresponding evidence.
- Every visible project link stays in the Tab order. Left/right arrows and Home/End move focus within each grid. Enter follows the link. More work filters apply only to additional studies.
- Galleries use a named dialog with visible Close, Escape, arrow navigation, original link and focus/scroll restoration. On short screens Details or Detalles reveals the caption on demand.
- Copy confirmation is solid amber for 1.8 seconds after a successful write; failed clipboard access gives an actionable message. No-JS hides copy controls while preserving mailto and selectable text.
- No global overflow clipping hides layout defects. Image/iframe aspect ratios reserve space; responsive variants preserve original files. Focus remains visible below measured sticky navigation.
- Responsive review covers 320, 360, 390, 768, 1024 and 1440 CSS pixels, with browser/assistive technology limits documented in the review.

## Maintenance

Keep the navigation and contact details consistent across the static pages. The main film CV is Lighting TD. Real-time and character animation CVs remain available from the CV section and Vi respectively. Maintain the MP4, poster, chapter track and timecodes together in index.html.

Asset Publisher & Loader follows AOVGuard and FarmFlow. Its case brings the native publish and rollback evidence near the opening and identifies cursor removal as a presentation edit.
