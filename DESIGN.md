---
name: Dustshift
description: "Orbital time trials with the Astra 07 endurance prototype."
colors:
  amber: "#ff6c32"
  aqua: "#65f8f1"
  ink: "#0b111d"
  ivory: "#fff6e4"
  action-ink: "#11131a"
  focus: "#ffb278"
  reserve: "#ffc083"
typography:
  speed:
    fontFamily: "Race"
    fontSize: "clamp(3.25rem,10.85vh,8.5rem)"
    lineHeight: 0.9
    letterSpacing: "0.005em"
  clock:
    fontFamily: "Race"
    fontSize: "clamp(2rem,6.35vh,5rem)"
    lineHeight: 0.9
    letterSpacing: "0.005em"
  heading:
    fontFamily: "Race, sans-serif"
    fontSize: "clamp(2.28rem,5.83vh,3.86rem)"
    lineHeight: 0.98
    letterSpacing: "0.001em"
  action:
    fontFamily: "Race, sans-serif"
    fontSize: "clamp(1.25rem,min(2.24vw,3.84vh),2.125rem)"
    lineHeight: 1
    letterSpacing: "0.035em"
  body:
    fontFamily: "Body, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.55
  label:
    fontFamily: "Wide, sans-serif"
    fontSize: "clamp(0.75rem,0.93vw,0.9375rem)"
    lineHeight: 1.32
    letterSpacing: "0.085em"
rounded:
  preview: "2px"
  key: "4px"
  tool: "5px"
  popup: "7px"
  circle: "50%"
spacing:
  pad: "6.45vw"
  rail: "clamp(20px,3.65vw,68px)"
  stack: "10px"
  swatches: "14px"
components:
  button-primary:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.action-ink}"
    typography: "{typography.action}"
    padding: "0 clamp(14px,1.79vw,32px)"
    height: "clamp(43px,7.72vh,78px)"
  button-primary-hover:
    backgroundColor: "#ff935b"
  button-secondary:
    backgroundColor: "#101723c7"
    textColor: "{colors.ivory}"
    typography: "{typography.action}"
    padding: "0 clamp(14px,1.79vw,32px)"
  tool:
    backgroundColor: "#0a111fc4"
    textColor: "{colors.ivory}"
    rounded: "{rounded.tool}"
    padding: "0 16px"
  course:
    textColor: "#f8f3ed"
    padding: "clamp(8px,1.57vh,22px) 0 0"
  swatch:
    size: "40px"
    rounded: "{rounded.circle}"
    padding: "4px"
  separation:
    height: "21px"
    width: "100%"
  parts:
    height: "44px"
    backgroundColor: "#112332"
    padding: "0 40px 0 14px"
    rounded: "{rounded.tool}"
  popup:
    width: "min(93vw,510px)"
    backgroundColor: "#0c1421f9"
    textColor: "{colors.ivory}"
    rounded: "{rounded.popup}"
    padding: "clamp(22px,4.2vh,44px) clamp(22px,3.3vw,48px)"
  touch:
    size: "clamp(53px,9.3vw,86px)"
    backgroundColor: "#09121ab5"
    rounded: "{rounded.circle}"
---
# Dustshift visual design

## Overview

**A Grand Prix poster in motion**

The Astra 07 sits low against a ringed planet. The player can change the landscape, turn the car in the garage and take that same car onto the road. The orange stripe on its porcelain bodywork carries through to the start button and the course selector.

The scenery fills the browser window. Draw the world on canvas and keep the controls in HTML so that keys, touch targets and focus indicators stay sharp as rendering resolution changes.

**Key characteristics**

- A large car silhouette against a luminous horizon.
- Slanted lettering and straight rows of timing figures.
- Controls at the edges with the road ahead in full view.

## Colors

**Signal orange** (`--amber`) marks the primary action, selected course and distance travelled. Use dark lettering on orange. **Aqua** (`--aqua`) connects the boost gauge to the cyan chevrons on the road. The rewind gauge is peach.

**Petrol ink** (`--ink`) and **warm ivory** (`--ivory`) keep text legible across the amber light of Ember Pass, the blue ice of Polar Run and the pink skyline of Neon Divide. Course lighting comes from `routes` in `engine.js`.

**The Selection Rule.** Pair selected colors with a shape change. The course gains a thick leading mark and the paint swatch gains an outer ring.

## Typography

Use the two rows of custom SVG paths from `type.js` for the wordmark. The embedded fonts have three CSS aliases.

| Alias | Embedded face | Use |
| --- | --- | --- |
| `Race` | Barlow Condensed Bold | Uppercase actions and headings, tabular time and speed |
| `Wide` | Montserrat Bold | Short labels, units of distance and keyboard hints |
| `Body` | Inter Regular | Instructions, settings and status messages |

Skew headings by −10° and timers by −8°. Keep times in `MM:SS.mmm` format, including leading zeros.

## Layout

On wide screens, align the wordmark and stacked actions to the left inset (`--pad`). Anchor tools and gauges closer to the edge (`--rail`). Keep three equal course columns along the bottom. Place the race clock at top left, progress at top center, rewind at bottom left and speed at bottom right.

At a width-to-height ratio of 1.06 or below, center the car, place the actions side by side and stack each course thumbnail above its name. Raise the gauges above touch controls. On short landscape screens, compact the menu at 590px high and hide thumbnails at 350px.

## Elevation & Depth

In `paint.js`, layer the sky, distant towers, ridges, asphalt and car. Contact shadows ground the tires. Darken the lower edge behind the course names. Use a 36px grid behind the exploded assembly. Keep the broad shadow (`0 20px 80px #0006`) for a dialog above a dimmed scene.

## Shapes

Skew the action background by −12° and keep the text and icon upright. The gauges lean further (−19°). Use small corner radii for tools and dialogs. Paint swatches and driving controls are circular.

## Components

- **Actions and tools.** Lead with an inline SVG icon. Show a key hint at the far edge when space permits. Start trial uses an orange gradient. Other primary actions use solid orange. Secondary actions have a thin pale border. On hover, actions slide right 5px. Pressing an action or tool moves it down 2px.
- **Course selector.** Draw each preview from its course sky. Show the distance and difficulty below the name. Use `aria-pressed` for course, paint and toggle states.
- **Garage and assembly.** Split each paint sample diagonally. Keep the separation slider, part selector and zoom controls below the model. Enable Isolate when a part is selected. Disable separation during isolation.
- **Dialogs and replay.** Keep the result time above the three statistics. Stack the available actions below them. Limit dialogs to 94% of the window height and allow internal scrolling. Move the replay scrubber to its own row on narrow screens.

## Do's and Don'ts

### Do

- **Do** keep the 3px peach focus outline visible around buttons and inputs.
- **Do** respect reduced motion by skipping the orange sweep and reducing camera movement.

### Don't

- **Don't** cover the road ahead with persistent controls.

