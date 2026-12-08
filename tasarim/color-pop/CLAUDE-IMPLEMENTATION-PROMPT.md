# CLAUDE IMPLEMENTATION BRIEF — KÜP ATÖLYESİ / COLOR POP

You are modifying an existing, working Turkish educational web app called **Küp Atölyesi**.
The app teaches the Grade 7 Geometry Solids unit. Students build 3D structures from unit
cubes, inspect orthographic views, unfold prisms, explore volume, and complete game tasks.

## Your task
Implement the supplied **Color Pop / Game Lab** design system in the existing project.
This is a visual redesign, not a rewrite of the app. First inspect the repository and identify
the existing framework, routes, components, state, and Three.js scene. Preserve all working
logic and all existing features. Do not replace working functionality with static mockups.

## Design direction
Make the interface noticeably more colorful, energetic and rewarding for 12–13-year-olds,
without looking childish. Think premium arcade game UI + geometry lab:
- bold saturated color blocks, crisp outlines, bright module identities
- energetic cyan, cobalt, hot pink, lime, orange and violet accents
- navy night theme and bright high-contrast daytime theme
- large readable headings, chunky tactile buttons, clear iconography
- playful but controlled geometric spark shapes and cube illustrations
- subtle gradients and short feedback animations; avoid excessive blur/glass effects
- do not imitate Minecraft or any existing game franchise; all visuals must be original
- no animal mascots, cartoon faces, or babyish pastel styling

## Source of truth and constraints
The original project brief and existing app behavior remain authoritative.
Do not remove, simplify away, or silently change any functionality listed below.
If the current implementation has a feature not listed here, preserve it too.

### Themes and devices
- Two themes: Night (default on personal devices) and Day (default on smartboard).
- Smartboard presentation mode: 1920x1080, larger type and controls; controls at least 56x56 px.
- Normal touch targets at least 44x44 px.
- Responsive: tablet landscape, tablet portrait, phone, desktop, smartboard.
- WCAG AA text contrast; color must never be the only carrier of meaning.
- Turkish language only; correct Turkish uppercase handling and decimal comma formatting.
- Bundle fonts locally; do not depend on external CDN.

### Fixed cube palette — keep exact values in the 3D learning objects
- Turuncu #E69F00
- Açık mavi #56B4E9
- Yeşil #009E73
- Sarı #F0E442
- Mavi #0072B2
- Kırmızı #D55E00
- Pembe #CC79A7
- Beyaz #F2F2F2
These cube colors must remain identical in both themes. Give every cube a dark outline so individual
unit cubes can be counted. The UI/module accent palette is separate and must not recolor the cubes.

## Deliverables in this package
- `tokens-color-pop.css`: design tokens for day/night/presentation and reusable button styles.
- `assets/icons/`: consistent 24px outline SVG icons using currentColor.
- `assets/modules/`: six original module icons.
- `assets/avatars/`: twelve abstract cube avatars, no faces.
- `assets/badges/`: eight geometric achievement badges.
- `reference/color-pop-ui-reference.png`: visual direction reference if included.
- `assets/fonts-README.md`: local font packaging notes.

Use these files rather than inventing a competing visual language. You may improve the implementation
where necessary, but keep the overall visual identity coherent.

## Screens and functionality to preserve

### Home
- Greeting and profile/XP strip.
- Six module cards with number, icon, title, short description, curriculum outcome tag
  (e.g. MAT.7.4.1), 0–3 stars and progress.
- Locked modules show “Yakında”.
- “Günün Yapısı”, “Kendini Dene”, “Öğretmen” cards.
- Background cube structure may assemble/disassemble subtly without blocking text.

### Global top bar
Home, profile pill (avatar, nickname, level, XP, title), theme toggle, sound toggle,
fullscreen, help, presentation mode.

### Profile modal
Avatar, nickname, level/XP, privacy hint (“Gerçek adını değil, bir takma ad yaz.”),
12 selectable avatars, 8 badges with locked/unlocked states.

### M1 — Küp Atölyesi
Keep all existing tools and interactions:
- Ekle / Sil / Boya / Döndür
- Undo / Redo
- Rotate structure left/right
- Example structures
- Save / Share / Photo / Clear
- 3D cube counter and gravity toggle
- Camera presets: Önden, Arkadan, Sağdan, Soldan, Üstten, Alttan, İzometrik
- Fixed 8-color cube palette
- Ground “ÖN” direction marker
- Orthographic view panels: Önden, Sağdan, Soldan, Üstten; optional Arkadan and Alttan
- Settings: hide views, colored view, numbered top view, rear/bottom views, grid size
- Ghost cube, delete highlight, hidden-view flip cards, colored/numbered views
- Phone layout: 3D scene first, bottom tabs Görünümler / Kamera / Ayarlar
- Keep every current save/share/photo/clear dialog and behavior

### Other modules
M2 Görünüm Dedektifi:
- Görünümü Çiz, Yapıyı Kur, Hangi Yapı?
- Easy/Medium/Hard and 60-second speed mode
- correct/incorrect cell feedback

M3 Açınım Laboratuvarı:
- a/b/c controls, unfold slider 0–100%, play/pause
- matching opposite-face colors, face area labels, step-by-step surface-area sum
- “Açınım mı, değil mi?”, “Açınım Tasarla”, “Karşı Yüz”
- printable black-and-white net sheet with glue tabs

M4 Doldur ve Karşılaştır:
- 2–3 transparent containers, unit cube / 1x1x2 brick / 2x2x2 cube
- counters, comparison statement, 24-cube challenge

M5 Birim Küp ve Hacim:
- counting strategies, exploded layers, discovery table, rule selection

M6 Hacim Birimleri ve Sıvılar:
- m³/dm³/cm³/mm³ ladder, aquarium/water lab, faucet, water level, measuring cups
- cm³ and L displays, unit tables, drag/drop < > =, Turkish decimal comma hint

M7 Kendini Dene:
- learning outcome, difficulty and question count settings
- multiple-choice, grid painting and numeric input
- hint, streak multiplier x2/x3, results by outcome, repeat links, stars and XP

M8 Öğretmen:
- task/test creation, large QR + link for smartboard, team duel, large scoreboard and timer
- printable A4 worksheet, black-and-white friendly

Also preserve daily challenge, site-owner management page, update notification, WebGL unsupported screen,
and not-found screen.

## Visual implementation rules
1. Use module colors as identifiers, not as giant full-screen backgrounds everywhere.
2. Make cards feel lively: strong colored header/side stripe, large number badge, module icon,
   progress, stars and short copy. Keep body text on a high-contrast surface.
3. Use 3D cube illustrations as accents; never put decorative objects over labels or controls.
4. Make primary buttons chunky and tactile with a darker lower edge. Press state moves down 2–3px.
5. Use a consistent 8px spacing rhythm and shared radii.
6. Use SVG assets from this package; icons should inherit currentColor.
7. Keep all hit areas large enough for touch. Do not use tiny text for critical controls.
8. Respect reduced motion. Never make celebration animations longer than one second.
9. Keep the 3D scene performant on mid-range tablets; avoid heavy backdrop-filter, large blur layers,
   huge shadows, and unnecessary postprocessing.
10. Maintain keyboard focus indicators and semantic labels.

## Typography and localization
- Display: Rubik ExtraBold 800.
- Body/UI: Nunito 600 and 800.
- Both must be bundled locally with Turkish glyphs: ğ Ğ ü Ü ş Ş ı İ ö Ö ç Ç.
- Use tabular numerals for counters, timer, scores and dimensions.
- Format decimals with comma (2,5), thousands with dot (1.000.000).
- Use `toLocaleUpperCase("tr-TR")` for Turkish uppercase.

## Suggested screen composition
- Home tablet landscape: top bar; hero greeting + featured cube; six modules in a 3x2 grid;
  bottom utility cards for daily challenge, quiz and teacher.
- Home phone: compact header, greeting/hero, vertically stacked or 2-column module cards,
  fixed bottom navigation if the existing app uses it.
- M1 tablet landscape: left tool rail, large central 3D stage, right orthographic panels/settings.
- M1 phone: 3D stage first; bottom tabs for views/camera/settings; tool actions remain reachable.
- Presentation: maximize stage and panels; simplify secondary decoration; minimum 56px controls.

## Work process
1. Inspect the repository and report the app stack and key files before editing.
2. Map current screens/features to existing components. Do not delete or rename routes without need.
3. Add tokens and reusable primitives first.
4. Redesign home and M1, then dialogs/profile, then remaining modules.
5. Test every existing interaction after styling.
6. Test both themes and all breakpoints, especially touch targets and smartboard.
7. Provide a concise summary of files changed, features preserved, and any remaining gaps.

## Acceptance checklist
- [ ] No existing feature or interaction has been removed.
- [ ] Day and Night themes both work.
- [ ] Smartboard presentation mode has >=56px controls.
- [ ] Normal touch targets >=44px.
- [ ] Cube palette values remain exact and theme-independent.
- [ ] 3D cube edges remain clearly countable.
- [ ] All text is Turkish and localized correctly.
- [ ] Fonts are local and include all Turkish glyphs.
- [ ] All module cards, dialogs, panels, toasts and states use the same design system.
- [ ] Reduced-motion and keyboard focus work.
- [ ] M2–M8 and teacher/print/admin screens are not omitted.
- [ ] No franchise imitation, mascot, or babyish styling.
