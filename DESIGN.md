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
  chart-very: "#3b1fb8"
  chart-somewhat: "#7a5cf0"
  chart-not: "#b3a2f7"
  chart-compare-other: "#b9b3c6"
  chart-good: "#1f7a4d"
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
  dark-chart-very: "#d6cbff"
  dark-chart-somewhat: "#9f86ff"
  dark-chart-not: "#6a4ae8"
  dark-chart-compare-other: "#5a5270"
  dark-chart-good: "#5fd39a"
typography:
  hero:
    fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "44px (56px at lg)"
    fontWeight: 600
    lineHeight: "50px (60px at lg)"
    letterSpacing: "-0.02em"
  display:
    fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "34px (44px at lg)"
    fontWeight: 600
    lineHeight: "40px (50px at lg)"
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 600
    lineHeight: "40px"
  headline-sm:
    fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: "34px"
  title:
    fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "23px"
    fontWeight: 600
    lineHeight: "30px"
  title-sm:
    fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: "26px"
  numeral:
    fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif"
    fontWeight: 600
    lineHeight: 1
    fontFeature: "'tnum'"
  body:
    fontFamily: "'Figtree Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
    fontFeature: "'cv11', 'ss01'"
  body-lg:
    fontFamily: "'Figtree Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: "26px"
  label:
    fontFamily: "'Figtree Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: "20px"
  caption:
    fontFamily: "'Figtree Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
  journal:
    fontFamily: "'Figtree Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.625
rounded:
  control: "12px"
  card: "20px"
  hero: "32px"
  pill: "9999px"
spacing:
  gutter: "20px"
  gutter-md: "32px"
  gutter-lg: "40px"
  card-pad: "20px"
  row-pad-x: "16px"
  section-gap: "32px"
  band-pad-md: "36px 40px"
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
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.danger}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "52px"
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "56px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "{spacing.card-pad}"
  list-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "12px 16px"
    height: "56px"
  goal-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "12px 16px"
    height: "76px"
  notice:
    backgroundColor: "{colors.violet-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "20px"
  notice-inline:
    backgroundColor: "{colors.violet-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 4px 8px 16px"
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
  segmented-tabs:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "4px"
  segmented-tabs-selected:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    height: "44px"
  dawn-band:
    backgroundColor: "{colors.dawn-band}"
    textColor: "{colors.band-ink}"
    rounded: "{rounded.hero}"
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
  progress-segment:
    backgroundColor: "{colors.sun-arc}"
    rounded: "{rounded.pill}"
    height: "6px"
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.hero}"
    width: "560px"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.dawn-paper}"
    rounded: "{rounded.control}"
    padding: "12px 20px"
  nav-rail:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    width: "240px"
  nav-rail-active:
    backgroundColor: "{colors.violet-soft}"
    textColor: "{colors.violet-text}"
    rounded: "{rounded.control}"
    height: "48px"
  nav-tab-bar-floating:
    backgroundColor: "{colors.dawn-paper}"
    rounded: "{rounded.pill}"
    width: "560px"
    height: "64px"
  nav-tab-active:
    backgroundColor: "{colors.violet-soft}"
    textColor: "{colors.violet-text}"
    rounded: "{rounded.pill}"
---

# Design System: Stride

## Overview

**Creative North Star: "The Day Is a Sunrise"**

Stride opens on a dawn band: a deep violet sky at the top of Today where the ring's sun rises over a horizon as the day's three steps are done. Everything else is morning: a warm-white page, white cards, a light rail. Electric violet does the work (actions, selection, the checked state, notices); sunrise orange is reserved for progress, streak, rest day and the sun itself, so warmth always means "you showed up." The band is the app's one big colour moment; every other surface stays calm so it keeps its weight. Before Today exists, the Welcome screen borrows the same band to introduce the sunrise.

The density is calm and phone-first: one column at 480px, large rows (76px goal rows, 56px list rows, 52px buttons, 56px fields), generous 20px card padding, and headings in Bricolage Grotesque that carry personality without shouting. All type sits on one roughly 1.2 scale (12 / 14 / 16 / 19 / 23 / 28 / 34 / 44 / 56) with paired line heights; nothing is set off-scale. Repeated things sit in flat, divided lists inside a single rounded card instead of stacks of separate cards. Depth comes from tonal steps and 1px rings; a single violet-tinted float shadow is kept for the few things that genuinely hover over the page.

Night mode is not an inversion but the same sky later: a near-black violet page (#100c1c family), the same roles brightened, a deeper band, and the sun's soft tint shifting to a dusk rose rather than brown. The ring's own sky follows the clock too (dawn, day, dusk, night with stars). The journal drops into its own quieter tone (the quiet ground, Figtree at reading size, no display face) so private writing feels set apart from the doing.

**Key Characteristics:**
- Bold dawn palette: warm-white page, electric violet actions, sunrise orange for progress only, one deep violet dawn band.
- The dawn band and its sunrise ring are the single memorable element; the sun's climb is the single load entrance, once per session.
- Bricolage Grotesque for headings and numerals; Figtree for UI and journal text; one 1.2 type scale.
- Radii by job: 12px controls, 20px cards and lists, 32px hero band and sheets, pills for chips and toggles.
- Flat by default: 1px rings and tonal surfaces; the float shadow only on toast, sheets and the floating tab bar.
- One authored interaction moment: completing a step (check draws, row warms, sun climbs, count ticks).
- One icon set: Lucide at stroke 1.75; one illustration language: horizon, sun, soft hills.

## Colors

A warm morning page with one deep violet sky: low-chroma neutrals warmed toward cream on the ground and tinted lilac in the surfaces, a saturated violet for doing, an orange family that appears only where progress lives, and a band palette that only exists inside the dawn band. Every page role has a light and a dark value; the dark values are the `dark-*` tokens and swap in under `[data-theme=dark]` through the same CSS custom properties (`--bg`, `--accent`, `--band`, `--sun-arc`, and so on). Band ink, band muted and band sun text are the same in both themes.

### Primary
- **Electric Violet** (violet): primary buttons, the checked goal circle, selected chips and choices, completed day-line stops, onboarding step bars, the evening "Journal, then plan tomorrow" call, chart marks, caret and native accent color. White text on it measures 6.02:1 (light); the dark page color on the dark value measures 6.71:1.
- **Violet Text** (violet-text): violet as text and icon color on the page: inline links ("Edit"), arrows, the active rail item and tab label, the tester ID, and the focus outline. 7.12:1 on the page (light), 8.6:1 (dark).
- **Violet Haze** (violet-soft): selected-but-quiet fills and every informational notice: the active rail item, the active tab capsule, selected Choice cards, reminder banners, goal guard notices, the test-mode privacy notes, the tester ID block, tags, text selection, and the top of the ring's sky on the plain page. Violet text on it measures 6.02:1 (light), 6.53:1 (dark).

### Secondary
- **Sunrise** (sun): the sun disc in the SunriseRing, the SunMark and the illustrations, and the warm end of the arc inside the band. Fill and arc only, never text.
- **Sun Arc** (sun-arc): strokes and bars that must read as progress on the page: the warm end of the plain-page ring arc, every progress bar (yearly goals, levels, group weeks, Year in Review), habit week segments and the survey's progress segments. 3.74:1 on the page and 3.38:1 on the surface-2 track (light); meets the 3:1 non-text minimum.
- **Peach Dawn / Dusk Rose** (sun-soft): the bottom of the ring's sky on the plain page, the illustrations' soft sun halo, and (mixed 55% into surface) the warm tint of a completed goal row. In dark mode it is a rose (#3d2235), deliberately not brown.

### Tertiary
- **Dawn Band** (dawn-band; dark-band in dark mode): the sky behind Today's greeting, streak and ring, and behind Welcome's mark, ring and headline. Band Ink (band-ink) text on it measures 13.58:1 light and 16.09:1 dark; Band Muted (band-muted) 8.32:1 and 9.86:1; Band Sun Text (band-sun-text), the streak flame and "Rest day ready", 8.22:1 and 9.74:1. Focus inside the band uses band ink.
- **Band ring palette** (band-sky-top, band-sky-bottom, band-arc-end, band-ring-track, band-horizon): inside the band the ring's arc runs from sunrise orange to pale lilac on a 14% white track and the horizon is band ink at 55%. The sky tokens are the dawn sky; the ring swaps its sky by local hour: dawn 5 to 10 (#3b2496 to #e0707a), day 10 to 17 (#5b45d9 to #d8664f), dusk 17 to 20 (#2a1670 to #f0603f), night (#0f0930 to #33207f, with seven fixed band-ink stars). The arc and sun never change with the hour. These values are scoped to the band and never appear on the page.

### Neutral
- **Dawn Paper** (dawn-paper): page background, the frosted tab bar (92% with blur) and sticky action footers (95% with blur); also the toast's text.
- **Surface** (surface): cards, list containers, fields, unselected chips, the selected segment, sheets and the desktop rail.
- **Surface 2** (surface-2): secondary buttons, the segmented-tabs track, the plain-page ring track, progress tracks, tags, hover fill, code blocks.
- **Line** (line): 1px rings around cards and lists, list dividers, the rail's right edge, the tab bar's edge, sheet footers, the day-line track, unchecked circles.
- **Ink** (ink): primary text, 17.3:1 on the page (16.86:1 dark). Also the toast and chart tooltip background (inverted).
- **Muted** (muted): secondary text, dates, sublines, inactive rail items and tabs; 6.82:1 on the page, 6.17:1 on surface-2 (7.95:1 dark).
- **Quiet** (quiet): the full-viewport journal and focus backdrop and journal text areas.
- **Danger** (danger): destructive actions and their warnings only (Delete everything, Replace with demo data, Turn off test mode); 6.23:1 light, 8.93:1 dark.
- **Chart** (chart): data marks in charts and Year in Review; equal to violet in both themes.

### Researcher Dashboard
The results page (results.html) reuses the app's tokens and adds a scoped chart palette, validated with the dataviz validator against surface in both themes.
- **Ordinal violet ramp** (chart-very, chart-somewhat, chart-not): the survey split runs strongest to lightest violet for very / somewhat / not disappointed; in dark mode the ramp inverts so "very" is the lightest, brightest step. Segment labels take white or ink to clear contrast (white on very 10.12:1, white on somewhat 4.55:1, ink on not 7.94:1).
- **Emphasis comparison** (violet vs chart-compare-other): the "very disappointed" group is the accent; everyone else is a neutral grey. The grey is deliberately quiet (2.03:1 on white), so every comparison bar carries its value as text beside it.
- **Benchmark meter**: violet fill on a violet-soft track with an ink tick at 40%. **Good** (chart-good) marks a benchmark met, with a check icon and text, never colour alone.

### Named Rules
**The One Sun Rule.** The orange family (sun, sun-arc, sun-soft, band-sun-text) appears only for progress, streak, rest day and the sun itself. A button, link, notice or selected state is never orange: notices use violet-soft or surface-2, and destructive warnings use danger.

**The Arc Contrast Rule.** Anything that draws progress as a stroke or bar on the page uses sun-arc, never sun; sun is a fill for the disc only, because it fails 3:1 against the light page. Inside the band, sun is the arc's start color because it clears 6:1 on the band.

**The One Band Rule.** The deep violet band appears on Today, and on Welcome before Today exists. The rail, cards, sheets and every other screen stay on the light page, so the band remains the one colour moment.

## Typography

**Display Font:** Bricolage Grotesque Variable (with ui-sans-serif, system-ui)
**Body Font:** Figtree Variable (with ui-sans-serif, system-ui), stylistic sets cv11 and ss01 on
**Journal Font:** Figtree Variable at reading size

**Character:** Bricolage brings a slightly quirky, youthful warmth to headings and numbers; Figtree keeps UI and long writing clean and friendly. Never childish.

### Hierarchy
- **Hero** (600, 44px rising to 56px at lg, -0.02em, max 14ch): the Welcome headline in the band only.
- **Display** (600, 34px rising to 44px at lg, -0.015em): the Today greeting in the dawn band only.
- **Headline** (600, 34px): screen titles (onboarding steps, Goals, survey end screens, with text-balance). **Headline small** (600, 28px) for secondary page headings (Welcome's "Let's get you started", results section titles) and the survey question at phone size (34px from md).
- **Title** (600, 23px): section headings ("Today's three", "Your day", "Tonight"), goal names in lists, sheet titles and the rail wordmark. **Title small** (600, 19px) in the TopBar, the Welcome mark and the Day-7 card.
- **Numeral** (600, tabular): the band's streak count (28px, 34px at md, 44px at lg), the ring's "1/3" (15% of ring size, with the "/3" at 9% in the ring's muted color), stepper values (44px), the tester ID (44px with 0.06em tracking on its consent screen; 28px in settings), percentages.
- **Body** (400, 16px/24px): default UI text, goal row titles at weight 500; reading bodies relaxed and capped at 68ch. The band's streak message is 16px snug, capped at 34ch.
- **Body large** (400, 19px/26px): intro lines under a headline (Welcome's band subline in band-muted, survey and consent explanations).
- **Label** (500, 14px/20px): field labels, legends, sublines, the band's date line, segmented tabs.
- **Caption** (500, 12px/16px): pills, tags, tab labels, day-line sublines, fine print.
- **Journal** (400, 19px, 1.625 leading): entry bodies and quiet text areas; the "How was today?" prompt is Figtree at 28px.

### Named Rules
**The One Scale Rule.** Every size comes from the 1.2 scale (12, 14, 16, 19, 23, 28, 34, 44, 56) with its paired line height. Arbitrary pixel sizes are not used; the ring's count is the only size computed from its container.

**The Two Faces Rule.** Headings and numerals are Bricolage; everything else is Figtree. Numbers that change (streak, counts, percentages, tester IDs) always get tabular figures.

**The Quiet Page Rule.** Journal surfaces never use the display face; private writing, and the titles above it, are set in Figtree on the quiet ground.

## Layout

Three breakpoints, read the same way in CSS and in `useBreakpoint` (for sizes CSS cannot reach, like the ring's SVG): base, md (768px), lg (1024px).

Phone (base): single column, content max 480px with 20px side gutters and 128px bottom padding to clear the tab bar. Tablet (md): content widens to 760px with 32px gutters; the tab bar lifts into a floating pill. Desktop (lg): the 240px light rail appears on the left, the tab bar hides, and content widens to 1120px with 40px gutters. Flow screens (onboarding, editors, survey) cap at 480, 640 and 720px across the three; the journal caps at 720px. The researcher dashboard is its own page, max 1200px with 20 to 32px gutters, and hides its controls in print.

Today on phones: the dawn band runs full bleed (it cancels the 20px gutter), starts at the top of the viewport with at least 32px top padding (more under a notch), has 28px bottom padding and rounds only its bottom corners. Inside it, the date and greeting sit above a row of the 168px ring on the left and the streak block on the right. Today's three follows 24px below.

Today at md and lg: the band becomes a fully rounded block inside the content column (24px from the top at md, 32px at lg), laid out as two columns: greeting with the streak block 28px below it on the left, the ring on the right (200px at md, 232px at lg). Padding is 36/40px at md and 40/48px at lg; the column gap 32px then 48px. Below the band the page splits into main `minmax(0,1fr)` and an aside (260 to 300px with a 32px gap at md; 320 to 380px with a 48px gap at lg).

Welcome: on phones the band sits on top with rounded bottom corners and the form follows on the page. From md the screen splits into two equal columns with 24px (40px at lg) gaps and page padding: the fully rounded band on the left carrying the SunMark, a decorative ring (220px at md, 280px at lg, 148px on phones) and the hero headline; the form centred on the right, max 400px.

Rhythm: section headings sit 12px above their content block; aside sections are 32px apart on phones and 16px from md. Rows are spaced by dividers, not gaps. Sticky TopBar is 56px (64px at lg), frosted at 90%. Long consent and share screens pin their actions in a sticky footer on phones (page color at 95% with blur and a top line) that becomes static from md.

## Elevation & Depth

Flat by default. Depth is tonal (page, surface, surface-2, and the band as the one deep tone) plus a 1px line ring around every card and list. The band carries no shadow; its depth is its color. One shadow token exists, tinted with the band's violet rather than grey, and it is reserved for things that float over the page.

### Shadow Vocabulary
- **Float** (`--shadow-float: 0 1px 2px rgb(42 22 112 / 0.06), 0 12px 32px -8px rgb(42 22 112 / 0.22)`): the toast, sheets and centred dialogs, the floating pill tab bar at md, and the dashboard's chart tooltip.
- **Segment lift** (`0 1px 2px rgb(42 22 112 / 0.08)`): the selected segment inside segmented tabs, paired with a line ring.
- **Toggle thumb** (Tailwind `shadow-sm`): lift on the switch knob.
- **Frosted bars** (`backdrop-filter: blur`): the phone tab bar, sticky TopBar and sticky action footers use translucency, not shadow.
- **Sheet backdrop**: ink-violet (rgb 16 12 28) fading to 45%.

### Named Rules
**The Flat Card Rule.** Cards, lists, notices and the dawn band carry a ring or nothing, never a shadow. A shadow means "this floats over the page": toast, sheet, the floating tab bar.

## Shapes

Rounded but varied, by job. Chips, filters, status pills, toggles, progress bars and the md tab bar are full pills; buttons, fields, choice cards, segmented tabs, rail items, inline notices and the toast use gently rounded 12px corners; cards, list containers, block notices and text areas use 20px; the dawn band and sheets use the largest corner, 32px (bottom corners only for the band on phones, top corners only for the phone bottom sheet; all four from md). Nested corners step in concentrically (the selected segment is 9px inside the 12px track's 4px padding). Circles mark state: the 36px check circle, 32px day-line stops, the sun. Lists clip their rows inside the card's rounded corners, and focus rings inside lists are drawn inset (-3px) so they are not cut off. The focus outline itself is 2px violet-text, offset 3px, at the control radius.

Icons are Lucide at a single 1.75 stroke, 24px by default (20px in rows, 14px in pills). Illustrations (journal, goals, plan, consent, day 7, thanks) share one 240 by 160 frame and are built from the brand's three shapes: a horizon line (ink at 22%), a sun, and soft rounded hills, coloured only from theme tokens so they work in both themes; they are always decorative and hidden from assistive tech.

## Components

### Buttons
Confident, soft, thumb-sized.
- **Shape:** gently rounded (12px), 52px minimum height (44px for compact card actions), 20px horizontal padding, 16px text.
- **Primary:** violet fill, white semibold text.
- **Secondary:** surface-2 fill, ink medium text. **Ghost:** transparent, ink. **Danger:** transparent with a line border and danger text, for destructive confirms only.
- **Hover / Active:** hover fills surface-2 (hover-capable devices only); press scales to 0.98 over 150ms (links styled as buttons use 0.97 over 140ms); primary dims to 95% brightness. Disabled is 45% opacity.
- **Pill actions** (e.g. "New goal"): 48px pill, surface-2 fill, icon plus label.

### Chips and Segmented Tabs
- **Filter chips:** 40px pills, surface with a line ring; selected is violet fill with white text, in a horizontally scrolling row.
- **Segmented tabs:** small exclusive choices (theme, lock time) as a radio group: a surface-2 track with 4px padding and 12px corners, 44px segments in 14px medium; the selected segment is surface with a line ring and segment lift, the rest muted, ink on hover.
- **Tags:** 12px medium text on surface-2 (category) or violet-soft with violet-text ("This month").
- **Band status pill:** inside the dawn band, "Rest day ready" is band-sun-text on 12% white with a moon icon; once used it drops to band-muted on 8% white.

### Cards / Containers
- **Corner Style:** 20px.
- **Background:** surface, with a 1px line ring.
- **Shadow Strategy:** none (see Elevation).
- **Internal Padding:** 20px (24px on the dashboard).
- **Empty state:** dashed line border on transparent, or an illustration beside a medium title and muted line.
- **Notices:** information the student should read (privacy notes, reminders, goal guard advice) sits on violet-soft with ink text: 20px corners and 20px padding as a block, 12px corners as an inline banner. Never orange.

### Lists
The workhorse. Repeated rows (today's three, goals, settings, look-back links, reading list, share summaries) are flat rows separated by line dividers inside one 20px card. Generic rows are 56px minimum with 16px padding, a medium title, a 14px muted detail and a muted chevron. Goal rows are 76px minimum with a 36px circle on the left; done rows mute their title and take the warm completed tint. Yearly goals show a 23px Bricolage title, a category tag and an 8px sun-arc bar on a surface-2 track with a tabular caption.

### Inputs / Fields
- **Style:** 56px tall, surface fill, 12px corners, 1px line ring, 16px minimum font (prevents iOS zoom).
- **Focus:** the ring thickens to 2px violet.
- **Error:** message below in danger; hints in muted.
- **Text areas:** 20px corners; quiet fill in the journal, surface elsewhere, with a tabular character count.
- **Choice cards:** radio groups drawn as 56px rounded cards; selected is violet-soft fill with a violet ring (2px in the survey).

### Sheets
Bottom sheets on phones, centred dialogs from md, built on the native dialog. Surface fill, 32px corners (top only on phones), max 560px wide and 88% of the viewport tall, float shadow. A 23px Bricolage title with a 44px close button, scrolling body, and an optional footer above a line. Enters by sliding up over 280ms on the drawer curve and leaves faster (200ms); from md it rises 16px from 98% scale over 240ms. Reduced motion keeps the fade and drops the slide.

### Toast
Inverted: ink fill, page-colored text, 12px corners, float shadow, medium line plus an optional 14px subline at 75%. Sits 96px above the bottom on phones (clearing the tab bar), 32px at lg beside the rail; rises 12px over 240ms and clears after 3.2s.

### Navigation
- **Phone tab bar:** five tabs, 64px tall, full width, frosted page color at 92% with a top line, respecting the home indicator. The active tab gets a 48 by 28px violet-soft capsule behind the icon and a violet-text 12px label; inactive tabs are muted.
- **Tablet floating pill (md):** the same tabs lift into a 560px pill centred 16px above the bottom edge, with a full line ring and the float shadow.
- **Desktop rail (lg):** a quiet 240px surface column with a 1px line on its right edge, the SunMark and "Stride" wordmark in Bricolage at the top, 48px items in 16px medium Figtree with 12px corners. Inactive items are muted; hover fills surface-2 and turns ink; the active item is a violet-soft fill with violet-text label and icon. A muted privacy line sits at the foot.
- **Tab change:** switching tabs crossfades the content over 160ms (opacity only), keyed by tab rather than every sub-route.
- **SunMark:** a sun half-risen over a horizon stroke; the sun is always the sun color, the horizon takes the current text color.

### Dawn Band (signature)
The top of Today, and the app's one colour moment. Dawn-band fill with band-ink text: the long date in 14px band-muted, the display greeting, then the streak block (flame in band-sun-text, tabular day count, a band-muted message, the band status pill) beside the sunrise ring. On phones it is full bleed with 32px bottom corners and the ring (168px) left of the streak; from md it is a 32px-rounded block with greeting and streak on the left and the ring (200px, 232px at lg) on the right. The band scopes its own ring palette and focus color, so anything placed inside it inherits band-safe values. Welcome reuses the band as the left half of its split.

### Sunrise Ring
The day as a sunrise. A ring (stroke about 4.5% of size, minimum 6px) on a track holds a sky disc that fades top to bottom, a horizon line at 60% height, and a sun disc (13% of size, always the sun color) clipped to above the horizon. As steps are done the arc fills from the bottom-left (warm end) toward the top-right (cool end) and the sun climbs; at zero a sliver peeks over the horizon. The "done/total" count sits just below the horizon in Bricolage numerals. On the band the sky follows the hour (dawn, day, dusk, night with stars).

The ring reads its colors from scoped variables (`--ring-track`, `--ring-arc-start`, `--ring-arc-end`, `--sky-top`, `--sky-bottom`, `--horizon`, `--ring-ink`, `--ring-muted`). On the plain page they default to surface-2 track, sun-arc to violet arc, violet-soft to sun-soft sky, and ink at 22% for the horizon (page ink at 25% in dark). Inside the dawn band they switch to the band ring palette.

Motion: the first Today paint of a browser session climbs the sun from below the horizon to today's height (sun 1100ms `cubic-bezier(0.16, 1, 0.3, 1)`, arc 900ms ease-out); later visits show it already in place. Decorative rings (Welcome) never play the entrance or use it up. After the entrance, the ring answers a tap: arc 400ms, sun 420ms. Reduced motion collapses the movement.

### Day Line
"Your day" is one horizontal track with four stops (Morning, Habits, Focus, Evening): 32px circles on a 2px line track, done stops filled violet with a check, pending stops page-colored with a dot. Labels in 16px medium, sublines in 12px muted.

### Goal Check (the authored moment)
Completing a step takes about 400ms and every part is a transition, so a quick double-tap retargets instead of restarting: the circle fills violet (160ms), the check path draws in (240ms after a 60ms delay), the row warms to sun-soft mixed 55% into surface (300ms), the ring's arc and sun advance (400ms, 420ms), the count under the ring ticks up from below (220ms), and phones that support it give a 12ms vibration. The circle presses to 0.9 on tap, and the toast reports how much closer the yearly goal moved. Ease-out `cubic-bezier(0.23, 1, 0.32, 1)` throughout. Unchecking reverses the colors without the vibration.

### Quiet Journal
Journal screens paint the full viewport in the quiet tone behind the page, use a quiet TopBar, and set entries in Figtree at 19px with relaxed leading. Entries list as plain divided rows without a container.

### Test Mode
A week-long tester flow that borrows the app's components rather than inventing its own.
- **Consent:** a consent illustration, two cards (what is counted, what is never collected), a violet-soft privacy note, and the join actions in a sticky footer.
- **Tester ID:** shown once in a violet-soft 20px block as a 44px tabular Bricolage numeral in violet-text with wide tracking; settings repeat it at 28px beside the test day.
- **Day-7 card:** on Today (in the main column on phones, the aside from md), a standard card with the day-7 illustration, a 19px title, a muted line, a compact primary action and a muted "Not now".
- **Survey:** one question per screen. Progress is a row of 6px pill segments in sun-arc on surface-2 (sun-arc fills each answered step, so the survey reads as a little sunrise) with a tabular "Question n of 5" above. Questions are 28px Bricolage (34px from md); answers are choice cards or a 20px-corner text area; each question fades in. A thanks screen with its illustration hands off to Share.
- **Share and settings:** the summary as divided lists in cards, a violet-soft note, a raw-data block on surface-2, actions in a sticky footer; turning test mode off is a danger confirm.

## Do's and Don'ts

### Do:
- **Do** use violet for every action, selection and notice, and the orange family only for progress, streak, rest day and the sun.
- **Do** draw progress strokes and bars on the page in sun-arc (3.3:1 or better on its track); keep sun for the disc fill and the band's arc.
- **Do** put repeated rows in one 20px card with line dividers.
- **Do** take every type size from the 1.2 scale with its line height; set headings and numerals in Bricolage Grotesque with tabular figures for changing numbers, and everything else in Figtree.
- **Do** use the radius by job: 12px controls, 20px cards, 32px band and sheets, pills for chips and toggles.
- **Do** keep tap targets large: 52px buttons, 56px fields, 56px list rows, 76px goal rows, 48px nav items, 44px segments.
- **Do** keep the sunrise as the only load entrance, once per session; every other motion answers a tap.
- **Do** keep the movement out under reduced motion but keep the fades and colour changes.
- **Do** give every color role a dark value and swap it through the CSS custom property, not with per-component overrides.
- **Do** color the ring by setting its scoped variables on a container (as the dawn band does), not by editing the ring.
- **Do** use Lucide icons at stroke 1.75 through the shared icon module.
- **Do** label chart values in text and validate any new chart palette; keep dashboard chart colours scoped to the results page.

### Don't:
- **Don't** build stat-card dashboards of tiles, extra rings and grey cards in the app; the dawn band's sunrise ring is the one memorable element.
- **Don't** use orange for buttons, links, focus, selection or notices.
- **Don't** put shadows on cards, lists, notices or the band; the float shadow is for the toast, sheets and the floating tab bar only.
- **Don't** use the dawn-band color for the rail, cards, sheets or other screens' headers; it appears on Today, and on Welcome before Today exists.
- **Don't** use danger for anything but destructive actions and their warnings.
- **Don't** use the display face on journal screens.
- **Don't** let dark-mode warm tints go brown; sun-soft is a dusk rose.
- **Don't** add ambient or decorative animation beyond the sunrise and the goal check; tab changes are a 160ms crossfade, nothing more.
