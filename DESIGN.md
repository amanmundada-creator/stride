---
name: Stride
description: Three small steps a day, shown as a sunrise; a private journal at night.
colors:
  lilac-ground: "#fbf8ff"
  surface: "#ffffff"
  lilac-surface-2: "#f1ecfb"
  lilac-line: "#e4dcf3"
  night-ink: "#1e1633"
  dusk-muted: "#5e5577"
  violet: "#6d4ae0"
  violet-ink: "#ffffff"
  violet-text: "#5a37cf"
  violet-soft: "#ece6fd"
  sun: "#ff8a3d"
  sun-arc: "#d95c12"
  sun-text: "#a3470a"
  sun-soft: "#ffe6d4"
  night-rail: "#22174a"
  rail-ink: "#ece7ff"
  rail-muted: "#a99fd1"
  danger: "#b42350"
  quiet: "#f6f2fd"
  chart: "#6d4ae0"
  dark-ground: "#130e20"
  dark-surface: "#1c1530"
  dark-surface-2: "#261e3d"
  dark-line: "#33294d"
  dark-ink: "#f1edff"
  dark-muted: "#aba2c7"
  dark-violet: "#a18bff"
  dark-violet-ink: "#130e20"
  dark-violet-text: "#b7a6ff"
  dark-violet-soft: "#2c2250"
  dark-sun: "#ff9c5a"
  dark-sun-arc: "#ff9c5a"
  dark-sun-text: "#ffad74"
  dark-sun-soft: "#3d2235"
  dark-night-rail: "#0d0917"
  dark-danger: "#ff8fa8"
  dark-quiet: "#171126"
  dark-chart: "#a18bff"
typography:
  display:
    fontFamily: "'Bricolage Grotesque Variable', ui-sans-serif, system-ui, sans-serif"
    fontSize: "32px (40px at lg)"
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
  pill: "9999px"
spacing:
  gutter: "20px"
  gutter-lg: "40px"
  panel-pad: "20px"
  row-pad-x: "16px"
  section-gap: "32px"
components:
  button-primary:
    backgroundColor: "{colors.violet}"
    textColor: "{colors.violet-ink}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "52px"
  button-secondary:
    backgroundColor: "{colors.lilac-surface-2}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "52px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "52px"
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "56px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "20px"
  list-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.night-ink}"
    padding: "12px 16px"
    height: "76px"
  chip-filter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  chip-filter-selected:
    backgroundColor: "{colors.violet}"
    textColor: "{colors.violet-ink}"
    rounded: "{rounded.pill}"
  status-pill-sun:
    backgroundColor: "{colors.sun-soft}"
    textColor: "{colors.sun-text}"
    rounded: "{rounded.pill}"
    padding: "6px 12px"
  progress-bar:
    backgroundColor: "{colors.sun-arc}"
    rounded: "{rounded.pill}"
    height: "8px"
  nav-rail:
    backgroundColor: "{colors.night-rail}"
    textColor: "{colors.rail-ink}"
    width: "240px"
  nav-tab-active:
    backgroundColor: "{colors.violet-soft}"
    textColor: "{colors.violet-text}"
    rounded: "{rounded.pill}"
---

# Design System: Stride

## Overview

**Creative North Star: "The Day Is a Sunrise"**

Stride is drawn as the hour before dawn turning into morning. The desktop rail is the night sky; the working ground is a lilac-white day; the one warm thing on screen is the sun, and it only moves when the student has actually done something. Violet does the work (actions, selection, the checked state); sunrise orange is reserved for progress, streak and the sun itself, so warmth always means "you showed up."

The density is calm and phone-first: one column at 480px, large rows (76px goal rows, 52px buttons, 56px fields), generous 20px panel padding, and headings in Bricolage Grotesque that carry personality without shouting. Repeated things sit in flat, divided lists inside a single rounded panel instead of stacks of separate cards. Depth comes from tonal steps and 1px lilac rings, not shadows.

Night mode is not an inversion but the same sky later: deep violet ground (#130e20 family), the same roles brightened, and the sun's soft tint shifts to a dusk rose rather than brown. The journal drops into its own quieter tone (the quiet ground, Figtree at reading size, no display face) so private writing feels set apart from the doing.

**Key Characteristics:**
- Night-to-dawn palette: deep violet night, lilac-white day, violet actions, sunrise orange for progress only.
- The sunrise ring is the single memorable element and the single load sequence.
- Bricolage Grotesque for headings and numerals; Figtree for UI and journal text.
- Flat divided lists in one 22px panel for repeated rows; pills for small controls.
- Flat by default: lilac rings and tonal surfaces, shadows only on floating elements.
- One authored interaction moment: ticking a step (check draws, sun climbs).

## Colors

A violet sky with one warm sun: cool, low-chroma neutrals tinted toward lilac, a confident violet for doing, and an orange family that appears only where progress lives. Every role has a light and a dark value; the dark values are the `dark-*` tokens and swap in under `[data-theme=dark]` through the same CSS custom properties (`--bg`, `--accent`, `--sun-arc`, and so on).

### Primary
- **Dawn Violet** (violet): primary buttons, the checked goal circle, selected chips and choices, completed day-line stops, the evening "Journal, then plan tomorrow" call, caret and native accent color. White text on it measures 5.67:1 (light); dark text on the dark value measures 6.89:1.
- **Violet Text** (violet-text): violet used as text and icon color on the ground: inline links ("Edit", "All reading"), arrows, the active mobile tab label, and the focus outline. 6.93:1 light, 8.92:1 dark.
- **Violet Haze** (violet-soft): selected-but-quiet fills: active tab capsule, selected Choice card, "This month" tag, search-match highlight, text selection, the top of the ring's sky.

### Secondary
- **Sunrise** (sun): the sun disc in the SunriseRing and the SunMark. Fill only, never text.
- **Sun Arc** (sun-arc): strokes and bars that must read as progress: the warm end of the ring's arc gradient and the yearly-goal progress bars. Measured 3.64:1 on the ground and 3.3:1 on the surface-2 track (light), 7.6:1 dark; meets the 3:1 non-text minimum.
- **Ember Text** (sun-text): orange as text or icon: the streak flame, "Rest day ready". 5.06:1 on sun-soft (light), 7.76:1 (dark).
- **Peach Dawn / Dusk Rose** (sun-soft): the bottom of the ring's sky and the rest-day pill background. In dark mode it is a rose (#3d2235), deliberately not brown.

### Tertiary
- **Night Rail** (night-rail): the desktop left rail, the sky before sunrise. Rail Ink (rail-ink) text on it measures 13.53:1, Rail Muted (rail-muted) 6.64:1 light and 8.02:1 dark. Focus inside the rail uses rail ink.

### Neutral
- **Lilac Ground** (lilac-ground): page background and the frosted bottom tab bar (92% with blur).
- **Surface** (surface): panels, list containers, fields, unselected chips.
- **Lilac Surface 2** (lilac-surface-2): secondary buttons, the ring track, progress-bar tracks, category tags, hover fill.
- **Lilac Line** (lilac-line): 1px rings around panels, list dividers, the day-line track, unchecked circles.
- **Night Ink** (night-ink): primary text, 16.4:1 on the ground. Also the toast background (inverted).
- **Dusk Muted** (dusk-muted): secondary text, dates, sublines; 6.57:1 on the ground, 5.96:1 on surface-2.
- **Quiet** (quiet): the full-viewport journal and focus backdrop.
- **Danger** (danger): destructive text only; 6.06:1 light, 8.77:1 dark.
- **Chart** (chart): data marks in charts, habit week strips and Year in Review bars; equal to violet in both themes.

### Named Rules
**The One Sun Rule.** The orange family (sun, sun-arc, sun-text, sun-soft) appears only for progress, streak, rest day and the sun itself. A button, link or selected state is never orange.

**The Arc Contrast Rule.** Anything that draws progress as a stroke or bar uses sun-arc, never sun; sun is a fill for the disc only, because it fails 3:1 against the light ground.

**The Night Rail Rule.** Night (night-rail) is the desktop navigation's color and the dark theme's sky. It is not a card or panel color in the light theme.

## Typography

**Display Font:** Bricolage Grotesque Variable (with ui-sans-serif, system-ui)
**Body Font:** Figtree Variable (with ui-sans-serif, system-ui), stylistic sets cv11 and ss01 on
**Journal Font:** Figtree Variable at reading size

**Character:** Bricolage brings a slightly quirky, youthful warmth to headings and numbers; Figtree keeps UI and long writing clean and friendly. Never childish.

### Hierarchy
- **Display** (600, 32px rising to 40px at lg, tight leading, -0.015em): the Today greeting only.
- **Headline** (600, 30px): screen titles (Goals, goal detail, with text-balance).
- **Title** (600, 20px; 18px in TopBar and reading items): section headings ("Today's three", "Your day", "Tonight") and goal names in lists.
- **Numeral** (600, tabular): streak count (24 to 30px), the ring's "1/3" (scaled to 15% of ring size, with the "/3" muted at 9%), stepper values (36px), percentages.
- **Body** (400, 16px): default UI text; reading bodies at 15px, relaxed leading, capped at 68ch.
- **Body Row** (500, 17px): goal row titles, so a tap target reads at a glance.
- **Label** (500, 14px): field labels, legends, sublines; 12px for pills and fine print; 11.5px under mobile tab icons.
- **Journal** (400, 19px, 1.625 leading): entry bodies; journal page titles use Figtree at 30 to 36px, not Bricolage.

### Named Rules
**The Two Faces Rule.** Headings and numerals are Bricolage; everything else is Figtree. Numbers that change (streak, counts, percentages) always get tabular figures.

**The Quiet Page Rule.** Journal surfaces never use the display face; private writing is set in Figtree on the quiet ground.

## Layout

Phone-first single column: content max 480px with 20px side gutters and 128px bottom padding to clear the tab bar. At lg (1024px) the 240px night rail appears on the left, the tab bar hides, and the content widens to 1120px with 40px gutters. Today becomes two columns (main `minmax(0,1fr)` and an aside of 320 to 380px, 48px column gap); the ring grows from 168px to 220px. Flow screens (onboarding, editors) cap at 720px; the journal also caps at 720px.

Rhythm: 32px top padding (48px at lg), section headings 36px above their content block on Today and 12px below, 32px between aside sections on mobile (16px at lg). Rows are spaced by dividers, not gaps. Sticky TopBar is 56px (64px at lg), frosted at 90%.

## Elevation & Depth

Flat by default. Depth is tonal (ground, surface, surface-2) plus a 1px lilac-line ring around every panel and list. Shadows exist only on things that float above the page.

### Shadow Vocabulary
- **Floating toast** (Tailwind `shadow-lg`: `0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`): the inverted ink toast near the bottom.
- **Toggle thumb** (`shadow-sm`: `0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)`): lift on the switch knob.
- **Frosted bars** (`backdrop-filter: blur`): the bottom tab bar and sticky TopBar use translucency, not shadow.

### Named Rules
**The Flat Panel Rule.** Panels, lists and cards carry a 1px ring, never a shadow. A shadow means "this floats over the page."

## Shapes

Rounded but varied, by job. Small controls and filters are full pills; buttons, fields, choice cards and nav items use gently rounded 16px corners; panels and list containers use 22px. Circles mark state: the 36px check circle, 32px day-line stops, the sun. Lists clip their rows inside the panel's rounded corners, and focus rings inside lists are drawn inset (-3px) so they are not cut off. The focus outline itself is 2px violet-text, offset 3px, with 10px rounding.

## Components

### Buttons
Confident, soft, thumb-sized.
- **Shape:** gently rounded (16px), 52px minimum height, 20px horizontal padding, 16px text.
- **Primary:** violet fill, white semibold text.
- **Secondary:** surface-2 fill, ink medium text. **Ghost:** transparent, ink. **Danger:** transparent with a lilac-line border and danger text.
- **Hover / Active:** hover fills surface-2 (hover-capable devices only); press scales to 0.98 over 150ms; primary dims to 95% brightness. Disabled is 45% opacity.
- **Pill actions** (e.g. "New goal"): 48px pill, surface-2 fill, icon plus label.

### Chips
- **Filter chips:** 40px pills, surface with a lilac ring; selected is violet fill with white text, in a horizontally scrolling row.
- **Tags:** 12px medium text on surface-2 (category) or violet-soft with violet-text ("This month").
- **Status pill:** sun-soft with sun-text for "Rest day ready"; surface-2 with muted text once used.

### Cards / Containers
- **Corner Style:** 22px.
- **Background:** surface, with a 1px lilac-line ring.
- **Shadow Strategy:** none (see Elevation).
- **Internal Padding:** 20px.
- **Empty state:** dashed lilac-line border on transparent, same radius.

### Lists
The workhorse. Repeated rows (today's three, goals, look-back links, reading list) are flat rows separated by lilac-line dividers inside one 22px panel. Goal rows are 76px minimum with a 36px circle on the left; done rows strike through in muted. Yearly goals show a title, a category tag and an 8px sun-arc bar on a surface-2 track with a tabular caption. The reading list is title (Bricolage 18px) plus a muted 15px body capped at 68ch.

### Inputs / Fields
- **Style:** 56px tall, surface fill, 16px corners, 1px lilac ring, 16px minimum font (prevents iOS zoom).
- **Focus:** the ring thickens to 2px violet.
- **Error:** message below in danger; hints in muted.
- **Choice cards:** radio groups drawn as 56px rounded cards; selected is violet-soft fill with a violet ring.

### Navigation
- **Desktop rail:** 240px night-rail column with the SunMark and "Stride" wordmark in Bricolage, 48px items in 15px medium Figtree. Inactive items are rail-muted; hover tints rail-ink at 6%; active tints at 12% with a small rail-ink dot on the right. A muted privacy line sits at the foot.
- **Mobile tab bar:** five tabs, 64px tall, frosted ground at 92% with a top line. The active tab gets a 48 by 28px violet-soft capsule behind the icon and a violet-text label.
- **SunMark:** a sun half-risen over a horizon stroke; the sun is always the sun color, the horizon takes the current text color.

### Sunrise Ring (signature)
The day as a sunrise. A ring (stroke about 4.5% of size, minimum 6px) on a surface-2 track holds a sky disc that fades from violet-soft at the top to sun-soft at the bottom, a horizon line at 60% height in ink at 22% opacity, and a sun disc (13% of size) clipped to above the horizon. As steps are done the arc fills from the bottom-left (sun-arc) toward the top-right (violet) and the sun climbs; at zero a sliver peeks over the horizon. The "done/total" count sits just below the horizon in Bricolage numerals. Sizes: 168px on mobile, 220px on desktop.

Motion: on first paint the sun climbs from below the horizon to today's height (sun 1100ms `cubic-bezier(0.16, 1, 0.3, 1)`, arc 900ms ease-out). This is the app's one load sequence; afterwards it moves only in answer to a tap. Reduced motion collapses it.

### Day Line
"Your day" is one horizontal track with four stops (Morning, Habits, Focus, Evening): 32px circles on a 2px lilac-line track, done stops filled violet with a check, pending stops ground-colored with a dot. Labels in 15px medium, sublines in 12px muted.

### Goal Check (the authored moment)
Ticking a step: the circle fills violet (180ms), the check path draws in (260ms after a 60ms delay), the row presses to 0.92 on tap, the toast reports how much closer the yearly goal moved, and the ring's sun climbs. Ease-out `cubic-bezier(0.23, 1, 0.32, 1)` throughout.

### Quiet Journal
Journal screens paint the full viewport in the quiet tone behind the page, use a quiet TopBar, and set entries in Figtree at 18 to 19px with relaxed leading. Entries list as plain divided rows without a container.

## Do's and Don'ts

### Do:
- **Do** use violet for every action and selection, and the orange family only for progress, streak, rest day and the sun.
- **Do** draw progress strokes and bars in sun-arc (3.3:1 or better on its track); keep sun for the disc fill.
- **Do** put repeated rows in one 22px panel with lilac-line dividers.
- **Do** set headings and numerals in Bricolage Grotesque with tabular figures for changing numbers, and everything else in Figtree.
- **Do** keep tap targets large: 52px buttons, 56px fields, 76px goal rows, 48px nav items.
- **Do** keep the sunrise as the only load sequence; every other motion answers a tap.
- **Do** give every color role a dark value and swap it through the CSS custom property, not with per-component overrides.

### Don't:
- **Don't** build stat-card dashboards of tiles, extra rings and grey cards; the sunrise ring is the one memorable element.
- **Don't** use orange for buttons, links, focus or selection.
- **Don't** put shadows on panels or lists; shadows are for floating elements only.
- **Don't** use the display face on journal screens.
- **Don't** let dark-mode warm tints go brown; sun-soft is a dusk rose.
- **Don't** add ambient or decorative animation beyond the sunrise and the goal check.
