---
name: Stride
description: Three small steps a day, shown as a sunrise; a private journal at night.
colors:
  dawn-paper: "#fffcf8"
  surface: "#ffffff"
  surface-2: "#f4eff9"
  line: "#ebe4f0"
  ink: "#1a1430"
  muted: "#5d566b"
  violet: "#6236ff"
  violet-ink: "#ffffff"
  violet-text: "#5126f0"
  violet-soft: "#ede6ff"
  sun: "#ff8a3d"
  sun-arc: "#d95c12"
  sun-soft: "#ffe6d4"
  dawn-band: "#2a1670"
  band-ink: "#fff6ec"
  band-muted: "#c9bdf2"
  band-sun-text: "#ffb27a"
  band-sky-top: "#3b2496"
  band-sky-bottom: "#e0707a"
  band-arc-end: "#c7b8ff"
  band-ring-track: "rgb(255 255 255 / 0.14)"
  band-horizon: "rgb(255 246 236 / 0.55)"
  danger: "#b42350"
  quiet: "#faf6f0"
  chart: "#6236ff"
  dark-paper: "#100c1c"
  dark-surface: "#1a1530"
  dark-surface-2: "#231c3d"
  dark-line: "#2f2750"
  dark-ink: "#f2eefb"
  dark-muted: "#aaa2c4"
  dark-violet: "#9f86ff"
  dark-violet-ink: "#100c1c"
  dark-violet-text: "#b3a0ff"
  dark-violet-soft: "#2a2152"
  dark-sun: "#ff9c5a"
  dark-sun-arc: "#ff9c5a"
  dark-sun-soft: "#3d2235"
  dark-band: "#1e1145"
  dark-danger: "#ff8fa8"
  dark-quiet: "#140f22"
  dark-chart: "#9f86ff"
typography:
  display:
    fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "32px (44px at lg)"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.25
  title:
    fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.375
  numeral:
    fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif"
    fontWeight: 600
    lineHeight: 1
    fontFeature: "'tnum'"
  body:
    fontFamily: "'Figtree Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'cv11', 'ss01'"
  body-row:
    fontFamily: "'Figtree Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 500
  label:
    fontFamily: "'Figtree Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
  journal:
    fontFamily: "'Figtree Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.625
rounded:
  control: "16px"
  panel: "22px"
  band: "32px"
  pill: "9999px"
spacing:
  gutter: "20px"
  gutter-lg: "40px"
  panel-pad: "20px"
  row-pad-x: "16px"
  section-gap: "32px"
  band-pad-lg: "40px 48px"
components:
  button-primary:
    backgroundColor: "{colors.violet}"
    textColor: "{colors.violet-ink}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "52px"
  button-secondary:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "52px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "52px"
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "56px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "20px"
  list-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "12px 16px"
    height: "76px"
  chip-filter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  chip-filter-selected:
    backgroundColor: "{colors.violet}"
    textColor: "{colors.violet-ink}"
    rounded: "{rounded.pill}"
  dawn-band:
    backgroundColor: "{colors.dawn-band}"
    textColor: "{colors.band-ink}"
    rounded: "{rounded.band}"
    padding: "{spacing.band-pad-lg}"
  status-pill-band:
    backgroundColor: "rgb(255 255 255 / 0.12)"
    textColor: "{colors.band-sun-text}"
    rounded: "{rounded.pill}"
    padding: "6px 12px"
  progress-bar:
    backgroundColor: "{colors.sun-arc}"
    rounded: "{rounded.pill}"
    height: "8px"
  nav-rail:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    width: "240px"
  nav-rail-active:
    backgroundColor: "{colors.violet-soft}"
    textColor: "{colors.violet-text}"
    rounded: "{rounded.control}"
    height: "48px"
  nav-tab-active:
    backgroundColor: "{colors.violet-soft}"
    textColor: "{colors.violet-text}"
    rounded: "{rounded.pill}"
---

# Design System: Stride

## Overview

**Creative North Star: "The Day Is a Sunrise"**

Stride opens on a dawn band: a deep violet sky at the top of Today where the ring's sun rises over a horizon as the day's three steps are done. Everything else is morning: a warm-white page, white panels, a light rail. Electric violet does the work (actions, selection, the checked state); sunrise orange is reserved for progress, streak and the sun itself, so warmth always means "you showed up." The band is the app's one big colour moment; every other surface stays calm so it keeps its weight.

The density is calm and phone-first: one column at 480px, large rows (76px goal rows, 52px buttons, 56px fields), generous 20px panel padding, and headings in Bricolage Grotesque that carry personality without shouting. Repeated things sit in flat, divided lists inside a single rounded panel instead of stacks of separate cards. Depth comes from tonal steps and 1px rings, not shadows.

Night mode is not an inversion but the same sky later: a near-black violet page (#100c1c family), the same roles brightened, a deeper band, and the sun's soft tint shifting to a dusk rose rather than brown. The journal drops into its own quieter tone (the quiet ground, Figtree at reading size, no display face) so private writing feels set apart from the doing.

**Key Characteristics:**
- Bold dawn palette: warm-white page, electric violet actions, sunrise orange for progress only, one deep violet dawn band.
- The dawn band and its sunrise ring are the single memorable element; the ring's climb is the single load sequence.
- Bricolage Grotesque for headings and numerals; Figtree for UI and journal text.
- Flat divided lists in one 22px panel for repeated rows; pills for small controls; 32px corners for the band.
- Flat by default: 1px rings and tonal surfaces, shadows only on floating elements.
- One authored interaction moment: ticking a step (check draws, sun climbs).

## Colors

A warm morning page with one deep violet sky: low-chroma neutrals warmed toward cream on the ground and tinted lilac in the surfaces, a saturated violet for doing, an orange family that appears only where progress lives, and a band palette that only exists inside the dawn band. Every page role has a light and a dark value; the dark values are the `dark-*` tokens and swap in under `[data-theme=dark]` through the same CSS custom properties (`--bg`, `--accent`, `--band`, `--sun-arc`, and so on). Band ink, band muted and band sun text are the same in both themes.

### Primary
- **Electric Violet** (violet): primary buttons, the checked goal circle, selected chips and choices, completed day-line stops, the evening "Journal, then plan tomorrow" call, chart marks, caret and native accent color. White text on it measures 6.02:1 (light); the dark page color on the dark value measures 6.71:1.
- **Violet Text** (violet-text): violet as text and icon color on the page: inline links ("Edit"), arrows, the active rail item and mobile tab label, and the focus outline. 7.12:1 on the page (light), 8.6:1 (dark).
- **Violet Haze** (violet-soft): selected-but-quiet fills: the active rail item, the active tab capsule, selected Choice cards, tags, text selection, and the top of the ring's sky on the plain page. Violet text on it measures 6.02:1 (light), 6.53:1 (dark).

### Secondary
- **Sunrise** (sun): the sun disc in the SunriseRing and the SunMark, and the warm end of the arc inside the band. Fill and arc only, never text.
- **Sun Arc** (sun-arc): strokes and bars that must read as progress on the page: the warm end of the plain-page ring arc and every progress bar. 3.74:1 on the page and 3.38:1 on the surface-2 track (light); meets the 3:1 non-text minimum.
- **Peach Dawn / Dusk Rose** (sun-soft): the bottom of the ring's sky on the plain page (the welcome screen). In dark mode it is a rose (#3d2235), deliberately not brown.

### Tertiary
- **Dawn Band** (dawn-band; dark-band in dark mode): the sky behind Today's greeting, streak and ring. Band Ink (band-ink) text on it measures 13.58:1 light and 16.09:1 dark; Band Muted (band-muted) 8.32:1 and 9.86:1; Band Sun Text (band-sun-text), the streak flame and "Rest day ready", 8.22:1 and 9.74:1. Focus inside the band uses band ink.
- **Band ring palette** (band-sky-top, band-sky-bottom, band-arc-end, band-ring-track, band-horizon): inside the band the ring's sky fades from deep violet to rose, the arc runs from sunrise orange to pale lilac on a 14% white track, and the horizon is band ink at 55%. These values are scoped to the band and never appear on the page.

### Neutral
- **Dawn Paper** (dawn-paper): page background and the frosted bottom tab bar (92% with blur).
- **Surface** (surface): panels, list containers, fields, unselected chips, and the desktop rail.
- **Surface 2** (surface-2): secondary buttons, the plain-page ring track, progress-bar tracks, tags, hover fill.
- **Line** (line): 1px rings around panels, list dividers, the rail's right edge, the tab bar's top edge, the day-line track, unchecked circles.
- **Ink** (ink): primary text, 17.3:1 on the page (16.86:1 dark). Also the toast background (inverted).
- **Muted** (muted): secondary text, dates, sublines, inactive rail items; 6.82:1 on the page, 6.17:1 on surface-2 (7.95:1 dark).
- **Quiet** (quiet): the full-viewport journal and focus backdrop and journal text areas.
- **Danger** (danger): destructive text only; 6.23:1 light, 8.93:1 dark.
- **Chart** (chart): data marks in charts and Year in Review; equal to violet in both themes.

### Named Rules
**The One Sun Rule.** The orange family (sun, sun-arc, sun-soft, band-sun-text) appears only for progress, streak, rest day and the sun itself. A button, link or selected state is never orange.

**The Arc Contrast Rule.** Anything that draws progress as a stroke or bar on the page uses sun-arc, never sun; sun is a fill for the disc only, because it fails 3:1 against the light page. Inside the band, sun is the arc's start color because it clears 6:1 on the band.

**The One Band Rule.** The deep violet band appears once, at the top of Today. The rail, panels and every other screen stay on the light page, so the band remains the one colour moment.

## Typography

**Display Font:** Bricolage Grotesque Variable (with ui-sans-serif, system-ui)
**Body Font:** Figtree Variable (with ui-sans-serif, system-ui), stylistic sets cv11 and ss01 on
**Journal Font:** Figtree Variable at reading size

**Character:** Bricolage brings a slightly quirky, youthful warmth to headings and numbers; Figtree keeps UI and long writing clean and friendly. Never childish.

### Hierarchy
- **Display** (600, 32px rising to 44px at lg, tight leading, -0.015em): the Today greeting in the dawn band only.
- **Headline** (600, 30px): screen titles (Goals, goal detail, with text-balance).
- **Title** (600, 20px; 18px in TopBar and reading items): section headings ("Today's three", "Your day", "Tonight") and goal names in lists.
- **Numeral** (600, tabular): the band's streak count (24px, 36px at lg), the ring's "1/3" (15% of ring size, with the "/3" at 9% in the ring's muted color), stepper values (36px), percentages.
- **Body** (400, 16px): default UI text; reading bodies at 15px, relaxed leading, capped at 68ch. The band's streak message is 15px (16px at lg), capped at 34ch.
- **Body Row** (500, 17px): goal row titles, so a tap target reads at a glance.
- **Label** (500, 14px): field labels, legends, sublines, the band's date line; 12px for pills and fine print; 11.5px under mobile tab icons.
- **Journal** (400, 19px, 1.625 leading): entry bodies; journal page titles use Figtree at 30 to 36px, not Bricolage.

### Named Rules
**The Two Faces Rule.** Headings and numerals are Bricolage; everything else is Figtree. Numbers that change (streak, counts, percentages) always get tabular figures.

**The Quiet Page Rule.** Journal surfaces never use the display face; private writing is set in Figtree on the quiet ground.

## Layout

Phone-first single column: content max 480px with 20px side gutters and 128px bottom padding to clear the tab bar. At lg (1024px) the 240px light rail appears on the left, the tab bar hides, and the content widens to 1120px with 40px gutters. Flow screens (onboarding, editors) cap at 720px; the journal also caps at 720px.

Today on mobile: the dawn band runs full bleed (it cancels the 20px gutter), starts at the top of the viewport with at least 32px top padding (more under a notch), has 28px bottom padding and rounds only its bottom corners. Inside it, the date and greeting sit above a row of the 168px ring on the left and the streak block on the right. Today's three follows 24px below.

Today at lg: 32px above the band, which becomes a fully rounded block inside the content column with 40px vertical and 48px horizontal padding, laid out as two columns (greeting, then the streak block 32px below it, on the left; the 232px ring on the right; 48px gap). Below the band, 32px down, the page splits into main `minmax(0,1fr)` and an aside of 320 to 380px with a 48px column gap.

Rhythm: section headings sit 12px above their content block; aside sections are 32px apart on mobile and 16px at lg. Rows are spaced by dividers, not gaps. Sticky TopBar is 56px (64px at lg), frosted at 90%.

## Elevation & Depth

Flat by default. Depth is tonal (page, surface, surface-2, and the band as the one deep tone) plus a 1px line ring around every panel and list. The band carries no shadow; its depth is its color. Shadows exist only on things that float above the page.

### Shadow Vocabulary
- **Floating toast** (Tailwind `shadow-lg`: `0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`): the inverted ink toast near the bottom.
- **Toggle thumb** (`shadow-sm`: `0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)`): lift on the switch knob.
- **Frosted bars** (`backdrop-filter: blur`): the bottom tab bar and sticky TopBar use translucency, not shadow.

### Named Rules
**The Flat Panel Rule.** Panels, lists, cards and the dawn band carry a ring or nothing, never a shadow. A shadow means "this floats over the page."

## Shapes

Rounded but varied, by job. Small controls, filters and status pills are full pills; buttons, fields, choice cards and rail items use gently rounded 16px corners; panels and list containers use 22px; the dawn band uses the largest corner, 32px (bottom corners only on mobile, where it meets the top of the screen; all four at lg). Circles mark state: the 36px check circle, 32px day-line stops, the sun. Lists clip their rows inside the panel's rounded corners, and focus rings inside lists are drawn inset (-3px) so they are not cut off. The focus outline itself is 2px violet-text, offset 3px, with 10px rounding.

## Components

### Buttons
Confident, soft, thumb-sized.
- **Shape:** gently rounded (16px), 52px minimum height, 20px horizontal padding, 16px text.
- **Primary:** violet fill, white semibold text.
- **Secondary:** surface-2 fill, ink medium text. **Ghost:** transparent, ink. **Danger:** transparent with a line border and danger text.
- **Hover / Active:** hover fills surface-2 (hover-capable devices only); press scales to 0.98 over 150ms; primary dims to 95% brightness. Disabled is 45% opacity.
- **Pill actions** (e.g. "New goal"): 48px pill, surface-2 fill, icon plus label.

### Chips
- **Filter chips:** 40px pills, surface with a line ring; selected is violet fill with white text, in a horizontally scrolling row.
- **Tags:** 12px medium text on surface-2 (category) or violet-soft with violet-text ("This month").
- **Band status pill:** inside the dawn band, "Rest day ready" is band-sun-text on 12% white with a moon icon; once used it drops to band-muted on 8% white.

### Cards / Containers
- **Corner Style:** 22px.
- **Background:** surface, with a 1px line ring.
- **Shadow Strategy:** none (see Elevation).
- **Internal Padding:** 20px.
- **Empty state:** dashed line border on transparent, same radius.

### Lists
The workhorse. Repeated rows (today's three, goals, look-back links, reading list) are flat rows separated by line dividers inside one 22px panel. Goal rows are 76px minimum with a 36px circle on the left; done rows strike through in muted. Yearly goals show a title, a category tag and an 8px sun-arc bar on a surface-2 track with a tabular caption. The reading list is title (Bricolage 18px) plus a muted 15px body capped at 68ch.

### Inputs / Fields
- **Style:** 56px tall, surface fill, 16px corners, 1px line ring, 16px minimum font (prevents iOS zoom).
- **Focus:** the ring thickens to 2px violet.
- **Error:** message below in danger; hints in muted.
- **Choice cards:** radio groups drawn as 56px rounded cards; selected is violet-soft fill with a violet ring.

### Navigation
- **Desktop rail:** a quiet 240px surface column with a 1px line on its right edge, the SunMark and "Stride" wordmark in Bricolage at the top, 48px items in 15px medium Figtree with 16px corners. Inactive items are muted; hover fills surface-2 and turns ink; the active item is a violet-soft fill with violet-text label and icon. A muted privacy line sits at the foot. Focus uses the standard violet-text outline.
- **Mobile tab bar:** five tabs, 64px tall, frosted page color at 92% with a top line. The active tab gets a 48 by 28px violet-soft capsule behind the icon and a violet-text label.
- **SunMark:** a sun half-risen over a horizon stroke; the sun is always the sun color, the horizon takes the current text color (ink on the rail).

### Dawn Band (signature)
The top of Today, and the app's one colour moment. Dawn-band fill with band-ink text: the long date in 14px band-muted, the display greeting, then the streak block (flame in band-sun-text, tabular day count, a band-muted message, the band status pill) beside the sunrise ring. On mobile it is full bleed with 32px bottom corners and the ring (168px) left of the streak; at lg it is a 32px-rounded block with greeting and streak on the left and the ring (232px) on the right. The band scopes its own ring palette and focus color, so anything placed inside it inherits band-safe values.

### Sunrise Ring
The day as a sunrise. A ring (stroke about 4.5% of size, minimum 6px) on a track holds a sky disc that fades top to bottom, a horizon line at 60% height, and a sun disc (13% of size, always the sun color) clipped to above the horizon. As steps are done the arc fills from the bottom-left (warm end) toward the top-right (cool end) and the sun climbs; at zero a sliver peeks over the horizon. The "done/total" count sits just below the horizon in Bricolage numerals.

The ring reads its colors from scoped variables (`--ring-track`, `--ring-arc-start`, `--ring-arc-end`, `--sky-top`, `--sky-bottom`, `--horizon`, `--ring-ink`, `--ring-muted`). On the plain page (the 132px decorative ring on the welcome screen) they default to surface-2 track, sun-arc to violet arc, violet-soft to sun-soft sky, and ink at 22% for the horizon (page ink at 25% in dark). Inside the dawn band they switch to the band ring palette.

Motion: on first paint the sun climbs from below the horizon to today's height (sun 1100ms `cubic-bezier(0.16, 1, 0.3, 1)`, arc 900ms ease-out). This is the app's one load sequence; afterwards it moves only in answer to a tap. Reduced motion collapses it.

### Day Line
"Your day" is one horizontal track with four stops (Morning, Habits, Focus, Evening): 32px circles on a 2px line track, done stops filled violet with a check, pending stops page-colored with a dot. Labels in 15px medium, sublines in 12px muted.

### Goal Check (the authored moment)
Ticking a step: the circle fills violet (180ms), the check path draws in (260ms after a 60ms delay), the row presses to 0.92 on tap, the toast reports how much closer the yearly goal moved, and the ring's sun climbs. Ease-out `cubic-bezier(0.23, 1, 0.32, 1)` throughout.

### Quiet Journal
Journal screens paint the full viewport in the quiet tone behind the page, use a quiet TopBar, and set entries in Figtree at 18 to 19px with relaxed leading. Entries list as plain divided rows without a container.

## Do's and Don'ts

### Do:
- **Do** use violet for every action and selection, and the orange family only for progress, streak, rest day and the sun.
- **Do** draw progress strokes and bars on the page in sun-arc (3.3:1 or better on its track); keep sun for the disc fill and the band's arc.
- **Do** put repeated rows in one 22px panel with line dividers.
- **Do** set headings and numerals in Bricolage Grotesque with tabular figures for changing numbers, and everything else in Figtree.
- **Do** keep tap targets large: 52px buttons, 56px fields, 76px goal rows, 48px nav items.
- **Do** keep the sunrise as the only load sequence; every other motion answers a tap.
- **Do** give every color role a dark value and swap it through the CSS custom property, not with per-component overrides.
- **Do** color the ring by setting its scoped variables on a container (as the dawn band does), not by editing the ring.

### Don't:
- **Don't** build stat-card dashboards of tiles, extra rings and grey cards; the dawn band's sunrise ring is the one memorable element.
- **Don't** use orange for buttons, links, focus or selection.
- **Don't** put shadows on panels, lists or the band; shadows are for floating elements only.
- **Don't** use the dawn-band color for the rail, panels or other screens' headers; it appears once, on Today.
- **Don't** use the display face on journal screens.
- **Don't** let dark-mode warm tints go brown; sun-soft is a dusk rose.
- **Don't** add ambient or decorative animation beyond the sunrise and the goal check.
