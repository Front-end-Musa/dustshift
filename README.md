# DUSTSHIFT

![Dustshift with the Astra 07 on Ember Pass](docs/dustshift.jpg)

**Orbital time trials · Astra 07**

A solo race through three fictional worlds. Use the cyan pads to keep the boost charged. On a long curve, lift off the boost early and steer before the first chevron. You have five seconds of rewind per race.

## Quick start

Use Node.js 22 or 24. The game builds offline with no package installation.

```sh
node build.cjs
node test.cjs
```

Open **dist/index.html** in your browser. On Linux you can use `xdg-open dist/index.html`.

[Program a rival](#race-your-code) · [Visual design](DESIGN.md) · [Build the car and landscapes](production/README.md)

## Play

Everything needed to play is inside. It runs offline and stays silent. Local records are tied to your browser and may be specific to the file location. If storage is blocked, best times last for the current tab.

| Course | Length | Pads | Gold time | Reference run |
| --- | ---: | ---: | ---: | ---: |
| Ember Pass | 4.2 km | 14 | 51 s | 45.090 s |
| Polar Run | 5.1 km | 17 | 61 s | 54.299 s |
| Neon Divide | 6.0 km | 20 | 71 s | 63.523 s |

The reference is a scripted run. Press **V** at the main menu to watch it on the selected track.

| Where | Controls |
| --- | --- |
| Menu | **1–3** choose a course, **Enter** starts, **G** opens the garage, **C** opens controls |
| Trial | **A / D** or **← / →** steer, **S** or **↓** brakes, **Space** boosts, **R** rewinds, **Esc** pauses |
| Garage | Drag to rotate, **1–3** switch paint, **X** opens the exploded model, **Save photo** exports a 2560 × 1440 PNG |
| Assembly | Drag to orbit, scroll to zoom, select a part to isolate it, use the slider to reassemble, **Esc** returns |
| Replay | **C** switches camera, **Space** toggles playback, the timeline seeks, the speed button cycles between 0.5× and 2× |

The car accelerates automatically. The Controls menu has switches for touch input, camera motion and the car that replays your personal best.

## Race your code

The starter function in **racer.cjs** controls your opponent. It misses three pads on Neon Divide. Try to get all twenty, then try to beat it at the keyboard.

Use a recent Node.js version from the extracted Dustshift directory. The build, tests and duel require only built-in modules. They were tested on Node.js 24.

```sh
node duel.cjs
```

1. Open **dist/duel.html**. Press **V** to watch your rival, or **Enter** to race it. The car ahead carries the label **RIVAL**. The sector times compare your run with its recording.
2. Edit **racer.cjs** and repeat the command. Reload the page to get your new opponent. The duel uses separate personal records from the original game.
3. For a first experiment, increase the steering term slightly when the road curves. Try adding `road(22).bend * car.v * car.v * 0.008` to the steering command. Watch the pad count as well as the finish time.

Each decision covers one sixtieth of a second. The controller returns `{ steer, boost, brake }`. Steering is clamped to −1 on the left and +1 on the right. The other two inputs are booleans. The controller runs in Node during the build. The duel file contains the resulting replays.

| Input | Meaning |
| --- | --- |
| `car.s`, `remaining`, `time` | Metres travelled, metres to the finish and elapsed seconds |
| `car.x`, `car.lat` | Lateral offset from the road centre and lateral speed, positive to the right |
| `car.v`, `car.power` | Speed in metres per second and available boost from 0 to 1 |
| `pad` | Next pad with lateral offset `x` and forward `distance`, or undefined after the last pad |
| `road(n)` | Road geometry n metres ahead, including signed bend and grade |

## Build details

All 222 textures, the fonts, the model, controls and game code travel with that single file. You can rename it or move it anywhere.

The tests drive all three courses with and without steering, check every pad and gold target, verify a five-second rewind across a sector boundary and compare the new replay with the first. They also draw each of the eight assemblies separately and check the packed file for external dependencies.

## Inside the game

- **engine.js** holds the course geometry, grip, boost, fixed-step physics and timing. A run keeps each simulation state for rewind. A saved replay keeps twenty samples per second and interpolates between them.
- **paint.js** projects road strips and scenery onto a 2D canvas. A series of rendered headings turns the car as you steer. The road and sky move independently.
- **model.js** draws 85,190 triangles in JavaScript. A depth buffer handles visibility and a second buffer records which part was drawn at each pixel. Selecting a part reads the same buffer. **view.js** controls orbit, picking and disassembly.
- **play.js** handles menus, keyboard and touch input, local records, adaptive rendering and replay cameras. **type.js** draws the wordmark. **DESIGN.md** covers the visual system.
- **production/** contains the editable car, geometry generator, landscape generators and the short film pipeline. Its own README covers the optional tools for making new art.
- **fonts.txt** contains the SIL Open Font Licenses for Barlow Condensed, Montserrat and Inter.

To change a route, look for `sections` in **engine.js**. Each entry sets the distance along the road, its horizontal direction and its elevation. The `pads` list uses −1, 0 and 1 for the three lanes. Keep one pad per 300 metres. Build again and check the run times.
